"use server";

import { eq } from "drizzle-orm";
import { start } from "workflow/api";
import { z } from "zod";
import { zfd } from "zod-form-data";

import { authActionClient } from "@/lib/actions/clients/auth";
import { entityAdminActionClient } from "@/lib/actions/clients/entity-admin";
import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";
import { followFeedback, unfollowFeedback } from "@/lib/followers";
import { updateFeedbackTags, updateTags } from "@/lib/update-tags";
import { newFeedbackWorkflow } from "@/workflows/feedback/new-feedback";
import { updateFeedbackWorkflow } from "@/workflows/feedback/update-feedback";
import { redis } from "@feedback/redis";

import { getFeedbackItemBySlugOrId } from "../queries/feedback";
import { track } from "@vercel/analytics/server";

const createFeedbackInputSchema = zfd.formData({
  title: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Please enter a title for your feedback",
      }),
  ),
  description: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Please provide a description",
      })
      .refine((val) => val.length <= 1000, {
        message: "Description must be less than 1000 characters",
      }),
  ),
  areaIds: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Please select at least one Product Area",
      })
      .transform((val) => val.split(","))
      .refine(
        (areas) =>
          areas.length > 0 && !areas.some((area) => area.trim() === ""),
        {
          message: "Please select at least one Product Area",
        },
      ),
  ),
  relatedLinks: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .transform((val) => {
        if (!val || val.trim() === "") return [];
        return val.split("\n").filter((link) => link.trim() !== "");
      }),
  ),
  linearUrl: zfd.text(z.url().optional()),
});

export const createNewFeedbackItem = authActionClient
  .metadata({ actionName: "createNewFeedbackItem", entity: "feedback" })
  .inputSchema(createFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const slug = parsedInput.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newFeedback = await db
      .insert(feedback)
      .values({ ...parsedInput, creator: user.id, slug })
      .onConflictDoNothing()
      .returning({ id: feedback.id })
      .then((rows) => rows[0]);

    // Handle case where insert was rejected due to unique constraint conflict
    if (!newFeedback) {
      throw new Error(
        "Feedback with this title already exists. Feedback titles must be unique.",
      );
    }

    // auto-follow feedback when user creates feedback
    await followFeedback(newFeedback.id, user.id);

    await start(newFeedbackWorkflow, [
      {
        slug,
        creatorId: user.id,
        feedbackId: newFeedback.id,
        areaIds: parsedInput.areaIds,
        title: parsedInput.title,
        description: parsedInput.description,
      },
    ]);

    return { success: true, data: { id: newFeedback.id, slug } };
  });

const updateLinearUrlInputSchema = zfd.formData({
  feedbackId: zfd.text(z.uuid()),
  linearUrl: zfd.text(
    z.url().refine((url) => url.includes("linear.app"), {
      message: "URL must be from linear.app",
    }),
  ),
});

export const updateFeedbackLinearUrl = authActionClient
  .metadata({ actionName: "updateFeedbackLinearUrl", entity: "feedback" })
  .inputSchema(updateLinearUrlInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { feedbackId, linearUrl } = parsedInput;

    const [updatedFeedback] = await db
      .update(feedback)
      .set({ linearUrl })
      .where(eq(feedback.id, feedbackId))
      .returning({
        id: feedback.id,
        linearUrl: feedback.linearUrl,
        slug: feedback.slug,
        areaIds: feedback.areaIds,
      });

    // Update feedback-related cache tags
    updateFeedbackTags(
      updatedFeedback.id,
      updatedFeedback.slug ?? undefined,
      updatedFeedback.areaIds ?? undefined,
    );

    // Update user-specific feedback cache
    updateTags([`feedback-${user.id}`]);

    return { success: true, data: updatedFeedback };
  });

const updateFeedbackInputSchema = zfd.formData({
  feedbackId: zfd.text(z.string().min(1)),
  title: zfd.text(
    z
      .string()
      .min(1, "Please enter a title for your feedback")
      .max(200, "Title must be less than 200 characters"),
  ),
  description: zfd.text(
    z
      .string()
      .min(1, "Please provide a description")
      .max(1000, "Description must be less than 1000 characters"),
  ),
  areaIds: zfd.text(
    z
      .string()
      .min(1, "Please select at least one Product Area")
      .transform((val) => val.split(","))
      .refine(
        (areas) =>
          areas.length > 0 && !areas.some((area) => area.trim() === ""),
        {
          message: "Please select at least one Product Area",
        },
      ),
  ),
  relatedLinks: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .transform((val) => {
        if (!val || val.trim() === "") return [];
        return val.split("\n").filter((link) => link.trim() !== "");
      }),
  ),
  linearUrl: zfd.text(z.string().optional()),
});

export const updateFeedback = entityAdminActionClient
  .metadata({ actionName: "updateFeedback", entity: "feedback" })
  .inputSchema(updateFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { feedbackId, ...updateData } = parsedInput;

    // Get old feedback to compare area changes
    const oldFeedback = await getFeedbackItemBySlugOrId({
      id: parsedInput.feedbackId,
    });

    const [updated] = await db
      .update(feedback)
      .set({
        ...updateData,
        linearUrl:
          updateData.linearUrl && updateData.linearUrl.trim() !== ""
            ? updateData.linearUrl
            : null,
      })
      .where(eq(feedback.id, feedbackId))
      .returning({ slug: feedback.slug, areaIds: feedback.areaIds });

    // Update feedback-related cache tags for new state
    updateFeedbackTags(
      feedbackId,
      updated.slug ?? undefined,
      updated.areaIds ?? undefined,
    );

    // If areas changed, also update old area cache tags
    if (oldFeedback?.areaIds) {
      const oldAreaTags = oldFeedback.areaIds.map(
        (areaId) => `feedback-area-${areaId}`,
      );
      updateTags(oldAreaTags);
    }

    // If slug changed, update old slug cache
    if (oldFeedback?.slug && oldFeedback.slug !== updated.slug) {
      updateTags([`feedback-slug-${oldFeedback.slug}`]);
    }

    // Update user-specific feedback cache
    updateTags([`feedback-${user.id}`]);

    // Start workflow to update embedding if title or description changed
    if (updateData.title || updateData.description) {
      const currentFeedback = await getFeedbackItemBySlugOrId({
        id: feedbackId,
      });
      if (currentFeedback) {
        const title = updateData.title || currentFeedback.title;
        const description =
          updateData.description || currentFeedback.description;

        await start(updateFeedbackWorkflow, [
          {
            feedbackId,
            title,
            description,
            areaIds: updated.areaIds,
          },
        ]);
      }
    }

    return { success: true, slug: updated.slug };
  });

const followFeedbackInputSchema = z.object({
  feedbackId: z.uuid(),
});

export const followFeedbackItem = authActionClient
  .metadata({ actionName: "followFeedbackItem", entity: "feedback" })
  .inputSchema(followFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { feedbackId } = parsedInput;

    await followFeedback(feedbackId, user.id);

    // Update feedback-related cache tags
    const feedbackItem = await getFeedbackItemBySlugOrId({ id: feedbackId });
    if (feedbackItem) {
      updateFeedbackTags(
        feedbackItem.id,
        feedbackItem.slug ?? undefined,
        feedbackItem.areaIds ?? undefined,
      );
    }

    // Update user-specific feedback cache
    updateTags([`feedback-${user.id}`]);

    return { success: true };
  });

const acceptRelatedFeedbackInputSchema = z.object({
  feedbackId: z.uuid(),
  relatedFeedbackId: z.uuid(),
});

export const acceptRelatedFeedback = entityAdminActionClient
  .metadata({
    actionName: "acceptRelatedFeedback",
    entity: "feedback",
  })
  .inputSchema(acceptRelatedFeedbackInputSchema)
  .action(async ({ parsedInput }) => {
    const { feedbackId, relatedFeedbackId } = parsedInput;

    // Update feedback record with related feedback ID
    await db
      .update(feedback)
      .set({ relatedFeedbackId })
      .where(eq(feedback.id, feedbackId));

    // Remove from Redis
    await redis.del(`related-feedback:${feedbackId}`);

    // Update cache tags
    const feedbackItem = await getFeedbackItemBySlugOrId({ id: feedbackId });
    if (feedbackItem) {
      updateFeedbackTags(
        feedbackItem.id,
        feedbackItem.slug ?? undefined,
        feedbackItem.areaIds ?? undefined,
      );
    }

    return { success: true };
  });

const unfollowFeedbackInputSchema = z.object({
  feedbackId: z.uuid(),
});

export const unfollowFeedbackItem = authActionClient
  .metadata({ actionName: "unfollowFeedbackItem", entity: "feedback" })
  .inputSchema(unfollowFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { feedbackId } = parsedInput;

    await unfollowFeedback(feedbackId, user.id);

    // Update feedback-related cache tags
    const feedbackItem = await getFeedbackItemBySlugOrId({ id: feedbackId });
    if (feedbackItem) {
      updateFeedbackTags(
        feedbackItem.id,
        feedbackItem.slug ?? undefined,
        feedbackItem.areaIds ?? undefined,
      );
    }

    // Update user-specific feedback cache
    updateTags([`feedback-${user.id}`]);

    return { success: true };
  });

const removeRelatedFeedbackInputSchema = z.object({
  feedbackId: z.string(),
  creator: z.string(),
});

export const removeRelatedFeedback = authActionClient
  .metadata({ actionName: "removeRelatedFeedback", entity: "feedback" })
  .inputSchema(removeRelatedFeedbackInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { feedbackId, creator } = parsedInput;

    // Authorization: only creator or admins can update
    if (user.id !== creator && !user.isAdmin) {
      throw new Error("Not authorized to remove related feedback.");
    }

    // Remove the related feedback relation
    await db
      .update(feedback)
      .set({ relatedFeedbackId: null })
      .where(eq(feedback.id, feedbackId));

    // Remove from Redis, if present
    await redis.del(`related-feedback:${feedbackId}`);

    // Update cache tags
    const feedbackItem = await getFeedbackItemBySlugOrId({ id: feedbackId });
    if (feedbackItem) {
      updateFeedbackTags(
        feedbackItem.id,
        feedbackItem.slug ?? undefined,
        feedbackItem.areaIds ?? undefined,
      );
    }

    // Analytics
    await track("Remove Related Feedback", {
      creator,
      feedbackId,
      removerId: user.id,
      timestamp: Date.now(),
    });

    return { success: true };
  });
