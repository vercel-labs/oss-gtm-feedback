"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { start } from "workflow/api";
import { z } from "zod";
import { zfd } from "zod-form-data";

import { authActionClient } from "@/lib/actions/clients/auth";
import { entityAdminActionClient } from "@/lib/actions/clients/entity-admin";
import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";
import { followRequest, unfollowRequest } from "@/lib/followers";
import { newRequestWorkflow } from "@/workflows/request/new-request";
import { updateRequestWorkflow } from "@/workflows/request/update-request";
import { redis } from "@feedback/redis";

import { getRequestBySlugOrId } from "../queries/requests";
import { track } from "@vercel/analytics/server";

const createRequestInputSchema = zfd.formData({
  title: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Please enter a title for your request",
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

export const createNewRequest = authActionClient
  .metadata({ actionName: "createNewRequest", entity: "request" })
  .inputSchema(createRequestInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const slug = parsedInput.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const newRequest = await db
      .insert(requests)
      .values({ ...parsedInput, creator: user.id, slug })
      .onConflictDoNothing()
      .returning({ id: requests.id })
      .then((rows) => rows[0]);

    // Handle case where insert was rejected due to unique constraint conflict
    if (!newRequest) {
      throw new Error(
        "Request with this title already exists. Request titles must be unique.",
      );
    }

    await followRequest(newRequest.id, user.id);

    await start(newRequestWorkflow, [
      {
        slug,
        creatorId: user.id,
        requestId: newRequest.id,
        areaIds: parsedInput.areaIds,
        title: parsedInput.title,
        description: parsedInput.description,
      },
    ]);

    return { success: true, data: { id: newRequest.id, slug } };
  });

const updateLinearUrlInputSchema = zfd.formData({
  requestId: zfd.text(z.uuid()),
  linearUrl: zfd.text(
    z
      .string()
      .optional()
      .default("")
      .refine((val) => val.trim().length > 0, {
        message: "Please enter a Linear URL",
      })
      .refine(
        (url) => {
          try {
            new URL(url);
            return true;
          } catch {
            return false;
          }
        },
        { message: "Please enter a valid URL" },
      )
      .refine((url) => url.includes("linear.app"), {
        message: "URL must be from linear.app",
      }),
  ),
});

export const updateRequestLinearUrl = authActionClient
  .metadata({ actionName: "updateRequestLinearUrl", entity: "request" })
  .inputSchema(updateLinearUrlInputSchema)
  .action(async ({ parsedInput }) => {
    const { requestId, linearUrl } = parsedInput;

    const [updatedRequest] = await db
      .update(requests)
      .set({ linearUrl })
      .where(eq(requests.id, requestId))
      .returning({
        id: requests.id,
        linearUrl: requests.linearUrl,
        slug: requests.slug,
        areaIds: requests.areaIds,
      });

    revalidatePath(`/requests/${updatedRequest.slug}`);

    return { success: true, data: updatedRequest };
  });

const updateRequestInputSchema = zfd.formData({
  requestId: zfd.text(z.string().min(1)),
  title: zfd.text(
    z
      .string()
      .min(1, "Please enter a title for your request")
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

export const updateRequest = entityAdminActionClient
  .metadata({ actionName: "updateRequest", entity: "request" })
  .inputSchema(updateRequestInputSchema)
  .action(async ({ parsedInput }) => {
    const { requestId, ...updateData } = parsedInput;

    // Get old request to compare area changes
    const oldRequest = await getRequestBySlugOrId({
      id: parsedInput.requestId,
    });

    const [updated] = await db
      .update(requests)
      .set({
        ...updateData,
        linearUrl:
          updateData.linearUrl && updateData.linearUrl.trim() !== ""
            ? updateData.linearUrl
            : null,
      })
      .where(eq(requests.id, requestId))
      .returning({ slug: requests.slug, areaIds: requests.areaIds });

    // Revalidate paths
    revalidatePath(`/requests/${updated.slug}`);

    if (oldRequest?.slug && oldRequest.slug !== updated.slug) {
      revalidatePath(`/requests/${oldRequest.slug}`);
    }

    if (updateData.title || updateData.description) {
      const currentRequest = await getRequestBySlugOrId({
        id: requestId,
      });
      if (currentRequest) {
        const title = updateData.title || currentRequest.title;
        const description =
          updateData.description || currentRequest.description;

        await start(updateRequestWorkflow, [
          {
            requestId,
            title,
            description,
            areaIds: updated.areaIds,
          },
        ]);
      }
    }

    return { success: true, slug: updated.slug };
  });

const followRequestInputSchema = z.object({
  requestId: z.uuid(),
});

export const followRequestAction = authActionClient
  .metadata({ actionName: "followRequest", entity: "request" })
  .inputSchema(followRequestInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { requestId } = parsedInput;

    await followRequest(requestId, user.id);

    const request = await getRequestBySlugOrId({ id: requestId });
    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    return { success: true };
  });

const acceptRelatedRequestInputSchema = z.object({
  requestId: z.uuid(),
  relatedRequestId: z.uuid(),
});

export const acceptRelatedRequest = entityAdminActionClient
  .metadata({
    actionName: "acceptRelatedRequest",
    entity: "request",
  })
  .inputSchema(acceptRelatedRequestInputSchema)
  .action(async ({ parsedInput }) => {
    const { requestId, relatedRequestId } = parsedInput;

    // Update request record with related request ID
    await db
      .update(requests)
      .set({ relatedRequestId })
      .where(eq(requests.id, requestId));

    // Remove from Redis
    await redis.del(`related-request:${requestId}`);

    const request = await getRequestBySlugOrId({ id: requestId });
    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    return { success: true };
  });

const unfollowRequestInputSchema = z.object({
  requestId: z.uuid(),
});

export const unfollowRequestAction = authActionClient
  .metadata({ actionName: "unfollowRequest", entity: "request" })
  .inputSchema(unfollowRequestInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { requestId } = parsedInput;

    await unfollowRequest(requestId, user.id);

    const request = await getRequestBySlugOrId({ id: requestId });
    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    return { success: true };
  });

const removeRelatedRequestInputSchema = z.object({
  requestId: z.string(),
  creator: z.string(),
});

export const removeRelatedRequest = authActionClient
  .metadata({ actionName: "removeRelatedRequest", entity: "request" })
  .inputSchema(removeRelatedRequestInputSchema)
  .action(async ({ parsedInput, ctx: { user } }) => {
    const { requestId, creator } = parsedInput;

    // Authorization: only creator or admins can update
    if (user.id !== creator && !user.isAdmin) {
      throw new Error("Not authorized to remove related request.");
    }

    // Remove the related request relation
    await db
      .update(requests)
      .set({ relatedRequestId: null })
      .where(eq(requests.id, requestId));

    await redis.del(`related-request:${requestId}`);

    const request = await getRequestBySlugOrId({ id: requestId });
    if (request?.slug) {
      revalidatePath(`/requests/${request.slug}`);
    }

    // Analytics
    await track("Remove Related Request", {
      creator,
      requestId,
      removerId: user.id,
      timestamp: Date.now(),
    });

    return { success: true };
  });
