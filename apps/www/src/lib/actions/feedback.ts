"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { start } from "workflow/api";
import { z } from "zod";
import { zfd } from "zod-form-data";

import { authActionClient } from "@/lib/actions/clients/auth";
import { entityAdminActionClient } from "@/lib/actions/clients/entity-admin";
import { db } from "@feedback/db";
import { feedback, severityEnum } from "@feedback/db/schema";
import { followRequest } from "@/lib/followers";
import { redis } from "@feedback/redis";
import { newFeedbackWorkflow } from "@/workflows/entry/new-entry";
import { processCustomerFeedback } from "@/workflows/process-customer-entry";

import { getRequestBySlugOrId } from "../queries/requests";

const createFeedbackInputSchema = zfd.formData({
  requestId: zfd.text(z.string().optional().default("")),
  severity: zfd.text(
    z.enum(severityEnum.enumValues, {
      message: "Severity level is required",
    }),
  ),
  accountId: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Account is required",
      }),
  ),
  opportunityId: zfd.text(z.string().optional().default("")),
  description: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Description is required",
      })
      .refine((val) => val.length <= 1000, {
        message: "Description must be less than 1000 characters",
      }),
  ),
  followRequest: zfd.text(z.stringbool()).optional(),
  externalLinks: zfd
    .text(
      z
        .string()
        .optional()
        .default("")
        .transform((val) => (val.trim() === "" ? [] : val.split(","))),
    )
    .optional(),
});

const updateFeedbackInputSchema = zfd.formData({
  feedbackId: zfd.text(z.string().min(1)),
  description: zfd.text(
    z
      .string()
      .min(1, "Please describe the customer pain")
      .max(1000, "Description must be less than 1000 characters"),
  ),
  severity: zfd.text(
    z.enum(severityEnum.enumValues, {
      message: "Please select a severity level",
    }),
  ),
  externalLinks: zfd
    .text(
      z
        .string()
        .optional()
        .default("")
        .transform((val) => (val.trim() === "" ? [] : val.split(","))),
    )
    .optional(),
});

const deleteFeedbackInputSchema = z.object({
  feedbackId: z.string().min(1),
});

export const createNewCustomerFeedback = authActionClient
  .metadata({ actionName: "createNewCustomerFeedback", entity: "feedback" })
  .inputSchema(createFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const {
      requestId,
      description,
      severity,
      accountId,
      opportunityId,
      externalLinks,
    } = parsedInput;

    if (requestId && requestId.trim().length > 0) {
      const newFeedback = await db
        .insert(feedback)
        .values({
          requestId,
          description,
          severity,
          accountId,
          opportunityId: opportunityId || null,
          externalLinks: externalLinks || [],
          creator: user.id,
          creationSource: "manual",
        })
        .onConflictDoNothing()
        .returning()
        .then((rows) => rows[0]);

      // Handle case where insert was rejected due to unique constraint conflict
      if (!newFeedback) {
        throw new Error(
          "Feedback for this request already exists. Feedback must have unique request IDs and slugs.",
        );
      }

      await followRequest(requestId, user.id);

      // Get request to get slug for workflow
      const request = await getRequestBySlugOrId({ id: requestId });

      if (!request) {
        throw new Error(`Request not found: ${requestId}`);
      }

      // Revalidate the request detail page to show the new feedback
      revalidatePath(`/requests/${request.slug}`);

      // Start async workflow for new feedback (includes cache, tracking, SFDC, and firehose)
      await start(newFeedbackWorkflow, [
        {
          feedbackId: newFeedback.id,
          severity,
          accountId,
          requestId,
          creatorId: user.id,
          requestSlug: request.slug,
        },
      ]);

      return {
        success: true,
        data: newFeedback,
        matched: true,
        requestSlug: request.slug,
      };
    }

    if (!description || description.trim().length === 0) {
      throw new Error("Description is required when request is not selected");
    }

    // Generate a unique ID for this unprocessed feedback
    const feedbackId = `${user.id}-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Store feedback data in Redis before starting workflow (for retry capability)
    const feedbackData = {
      userId: user.id,
      customerPain: description,
      severity,
      accountId,
      opportunityId: opportunityId || "",
      links: externalLinks || [],
      source: "ui" as const,
      createdAt: new Date().toISOString(),
    };

    await redis.set(`unprocessed-feedback:${feedbackId}`, feedbackData);

    // Start workflow asynchronously - no DB operations, returns immediately
    await start(processCustomerFeedback, [
      {
        severity,
        accountId,
        source: "ui",
        userId: user.id,
        customerPain: description,
        links: externalLinks || [],
        opportunityId: opportunityId || "",
        // Include feedbackId so workflow can clean up Redis on success
        feedbackId,
      },
    ]);

    // Return immediately with success message indicating workflow is processing
    return { success: true, data: null, matched: false, workflowStarted: true };
  });

export const updateFeedback = entityAdminActionClient
  .metadata({ actionName: "updateFeedback", entity: "feedback" })
  .inputSchema(updateFeedbackInputSchema)
  .action(async ({ parsedInput }) => {
    const updated = await db
      .update(feedback)
      .set({
        description: parsedInput.description,
        severity: parsedInput.severity,
        externalLinks: parsedInput.externalLinks || [],
      })
      .where(eq(feedback.id, parsedInput.feedbackId))
      .returning({
        requestId: feedback.requestId,
        accountId: feedback.accountId,
      })
      .then((rows) => rows[0]);

    // Get request to get slug for revalidation
    const request = await getRequestBySlugOrId({
      id: updated.requestId,
    });

    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    return { success: true };
  });

export const deleteFeedback = authActionClient
  .metadata({ actionName: "deleteFeedback", entity: "feedback" })
  .inputSchema(deleteFeedbackInputSchema)
  .action(async ({ parsedInput }) => {
    const deleted = await db
      .delete(feedback)
      .where(eq(feedback.id, parsedInput.feedbackId))
      .returning({
        requestId: feedback.requestId,
        accountId: feedback.accountId,
      })
      .then((rows) => rows[0]);

    // Get request to get slug for revalidation
    const request = await getRequestBySlugOrId({
      id: deleted.requestId,
    });

    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    return { success: true };
  });
