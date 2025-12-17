"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { start } from "workflow/api";
import { z } from "zod";
import { zfd } from "zod-form-data";

import { authActionClient } from "@/lib/actions/clients/auth";
import { entityAdminActionClient } from "@/lib/actions/clients/entity-admin";
import { db } from "@feedback/db";
import { entries, severityEnum } from "@feedback/db/schema";
import { followFeedback } from "@/lib/followers";
import { redis } from "@feedback/redis";
import { updateEntryTags, updateTags } from "@/lib/update-tags";
import { newEntryWorkflow } from "@/workflows/entry/new-entry";
import { processCustomerEntry } from "@/workflows/process-customer-entry";

import { getFeedbackItemBySlugOrId } from "../queries/feedback";

const createEntryInputSchema = zfd.formData({
  feedbackId: zfd.text(z.string().optional().default("")),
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
  followEntry: zfd.text(z.stringbool()).optional(),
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

const updateEntryInputSchema = zfd.formData({
  entryId: zfd.text(z.string().min(1)),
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

const deleteEntryInputSchema = z.object({
  entryId: z.string().min(1),
});

export const createNewCustomerEntry = authActionClient
  .metadata({ actionName: "createNewCustomerEntry", entity: "entry" })
  .inputSchema(createEntryInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const {
      feedbackId,
      description,
      severity,
      accountId,
      opportunityId,
      externalLinks,
    } = parsedInput;

    // If feedbackId is provided, use direct DB insert (fast path)
    if (feedbackId && feedbackId.trim().length > 0) {
      const newEntry = await db
        .insert(entries)
        .values({
          feedbackId,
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
      if (!newEntry) {
        throw new Error(
          "An entry for this feedback item already exists. Entries must have unique feedback IDs and slugs.",
        );
      }

      // auto-follow feedback when user creates an entry
      await followFeedback(feedbackId, user.id);

      // Get feedback item to get slug for workflow
      const feedbackItem = await getFeedbackItemBySlugOrId({ id: feedbackId });

      // Update all related cache tags
      updateEntryTags(feedbackId, user.id, newEntry.id, accountId);

      // Update feedback metadata cache
      if (feedbackItem?.slug) {
        updateTags([`feedback-metadata-${feedbackItem.slug}`]);
        // revalidate the feedback detail page to show the new entry
        revalidatePath(`/requests/${feedbackItem.slug}`);
      }

      // Start async workflow for new entry (includes cache, tracking, SFDC, and firehose)
      await start(newEntryWorkflow, [
        {
          entryId: newEntry.id,
          severity,
          accountId,
          feedbackId,
          creatorId: user.id,
          feedbackSlug: feedbackItem?.slug || null,
        },
      ]);

      return { success: true, data: newEntry, matched: true };
    }

    // If no feedbackId, start workflow for semantic search and matching (async)
    if (!description || description.trim().length === 0) {
      throw new Error(
        "Description is required when feedback item is not selected",
      );
    }

    // Generate a unique ID for this unprocessed entry
    const entryId = `${user.id}-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Store entry data in Redis before starting workflow (for retry capability)
    const entryData = {
      userId: user.id,
      customerPain: description,
      severity,
      accountId,
      opportunityId: opportunityId || "",
      links: externalLinks || [],
      source: "ui" as const,
      createdAt: new Date().toISOString(),
    };

    await redis.set(`unprocessed-entry:${entryId}`, entryData);

    // Start workflow asynchronously - no DB operations, returns immediately
    await start(processCustomerEntry, [
      {
        severity,
        accountId,
        source: "ui",
        userId: user.id,
        customerPain: description,
        links: externalLinks || [],
        opportunityId: opportunityId || "",
        // Include entryId so workflow can clean up Redis on success
        entryId,
      },
    ]);

    // Return immediately with success message indicating workflow is processing
    return { success: true, data: null, matched: false, workflowStarted: true };
  });

export const updateEntry = entityAdminActionClient
  .metadata({ actionName: "updateEntry", entity: "entry" })
  .inputSchema(updateEntryInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const updated = await db
      .update(entries)
      .set({
        description: parsedInput.description,
        severity: parsedInput.severity,
        externalLinks: parsedInput.externalLinks || [],
      })
      .where(eq(entries.id, parsedInput.entryId))
      .returning({
        feedbackId: entries.feedbackId,
        accountId: entries.accountId,
      })
      .then((rows) => rows[0]);

    // Update all related cache tags
    updateEntryTags(
      updated.feedbackId,
      user.id,
      parsedInput.entryId,
      updated.accountId,
    );

    return { success: true };
  });

export const deleteEntry = authActionClient
  .metadata({ actionName: "deleteEntry", entity: "entry" })
  .inputSchema(deleteEntryInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const deleted = await db
      .delete(entries)
      .where(eq(entries.id, parsedInput.entryId))
      .returning({
        feedbackId: entries.feedbackId,
        accountId: entries.accountId,
      })
      .then((rows) => rows[0]);

    // Get feedback item to get slug for metadata cache invalidation
    const feedbackItem = await getFeedbackItemBySlugOrId({
      id: deleted.feedbackId,
    });

    // Update all related cache tags
    updateEntryTags(
      deleted.feedbackId,
      user.id,
      parsedInput.entryId,
      deleted.accountId,
    );

    // Update feedback metadata cache
    if (feedbackItem?.slug) {
      updateTags([`feedback-metadata-${feedbackItem.slug}`]);
    }

    return { success: true };
  });
