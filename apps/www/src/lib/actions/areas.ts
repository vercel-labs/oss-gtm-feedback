"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { zfd } from "zod-form-data";

import { db } from "@feedback/db";
import { areas } from "@feedback/db/schema";
import { SERVER_ENV } from "@/lib/env.server";
import { updateTags } from "@/lib/update-tags";
import { generateSlug } from "@/lib/utils";

import { ActionError } from "./clients";
import { authActionClient } from "./clients/auth";

// helper function to clean firehose channel input
const cleanFirehoseChannel = (
  input: string | undefined,
): string | undefined => {
  if (!input || input.trim() === "") return undefined;

  const cleaned = input
    .trim()
    .replace(/^#firehose-/, "")
    .replace(/^firehose-/, "");

  return cleaned === "" ? undefined : cleaned;
};

// schemas
const areaSchema = z.object({
  name: z.string().min(1, "name is required").max(100),
  description: z.string().min(1, "description is required").max(500),
  firehoseChannel: z.string().optional().transform(cleanFirehoseChannel),
});

const areaFormSchema = zfd.formData({
  name: zfd.text(z.string().min(1, "name is required").max(100)),
  description: zfd.text(z.string().min(1, "description is required").max(500)),
  firehoseChannel: zfd.text(
    z.string().optional().transform(cleanFirehoseChannel),
  ),
});

const _updateAreaSchema = areaSchema.extend({
  id: z.string().min(1),
});

const updateAreaFormSchema = zfd.formData({
  id: zfd.text(z.string().min(1)),
  name: zfd.text(z.string().min(1, "name is required").max(100)),
  description: zfd.text(z.string().min(1, "description is required").max(500)),
  firehoseChannel: zfd.text(
    z.string().optional().transform(cleanFirehoseChannel),
  ),
});

export const createArea = authActionClient
  .metadata({ actionName: "createArea", entity: "area" })
  .inputSchema(areaFormSchema)
  .action(async ({ parsedInput }) => {
    const { name, description, firehoseChannel } = parsedInput;

    // check if area with same name exists
    const existingArea = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.name, name),
    });

    if (existingArea) {
      throw new ActionError("area with this name already exists");
    }

    const slug = generateSlug(name);

    // check if slug exists
    const existingSlug = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.slug, slug),
    });

    if (existingSlug) {
      throw new ActionError("area with similar name already exists");
    }

    const newArea = await db
      .insert(areas)
      .values({
        id: crypto.randomUUID(),
        name,
        slug,
        description,
        firehoseChannel: firehoseChannel || null,
      })
      .returning();

    updateTags(["all-areas"], true);
    revalidatePath("/areas");
    revalidatePath("/manage/areas");

    return { success: true, area: newArea[0] };
  });

export const updateArea = authActionClient
  .metadata({ actionName: "updateArea", entity: "area" })
  .inputSchema(updateAreaFormSchema)
  .action(async ({ parsedInput }) => {
    const { id, name, description, firehoseChannel } = parsedInput;

    // check if area exists
    const existingArea = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.id, id),
    });

    if (!existingArea) {
      throw new ActionError("area not found");
    }

    // check if name is taken by another area
    if (name !== existingArea.name) {
      const nameExists = await db.query.areas.findFirst({
        where: (areas, { eq, ne, and }) =>
          and(eq(areas.name, name), ne(areas.id, id)),
      });

      if (nameExists) {
        throw new ActionError("area with this name already exists");
      }
    }

    const slug = generateSlug(name);

    // check if slug is taken by another area
    if (slug !== existingArea.slug) {
      const slugExists = await db.query.areas.findFirst({
        where: (areas, { eq, ne, and }) =>
          and(eq(areas.slug, slug), ne(areas.id, id)),
      });

      if (slugExists) {
        throw new ActionError("area with similar name already exists");
      }
    }

    const updatedArea = await db
      .update(areas)
      .set({
        name,
        slug,
        description,
        firehoseChannel: firehoseChannel || null,
      })
      .where(eq(areas.id, id))
      .returning();

    updateTags(
      ["all-areas", `area-${existingArea.slug}`, `area-${slug}`],
      true,
    );
    revalidatePath("/areas");
    revalidatePath("/manage/areas");
    revalidatePath(`/areas/${existingArea.slug}`);
    if (slug !== existingArea.slug) {
      revalidatePath(`/areas/${slug}`);
    }

    return { success: true, area: updatedArea[0] };
  });

// Insights feedback action
const insightsFeedbackSchema = z.object({
  areaSlug: z.string().min(1),
  reportGeneratedAt: z.string().min(1),
  rating: z.enum(["up", "down"]),
  comment: z.string().optional(),
});

export const submitInsightsFeedback = authActionClient
  .metadata({ actionName: "submitInsightsFeedback", entity: "area" })
  .inputSchema(insightsFeedbackSchema)
  .action(async ({ parsedInput, ctx }) => {
    const { areaSlug, reportGeneratedAt, rating, comment } = parsedInput;
    const userName = ctx.user?.name || "Unknown user";
    const userEmail = ctx.user?.email || "unknown";

    const emoji = rating === "up" ? "👍" : "👎";
    const ratingText = rating === "up" ? "Helpful" : "Not helpful";

    const message = [
      `${emoji} *Product Area Insights Feedback*`,
      "",
      `*Area:* \`${areaSlug}\``,
      `*Rating:* ${ratingText}`,
      `*User:* ${userName} (${userEmail})`,
      `*Report generated:* ${new Date(reportGeneratedAt).toLocaleString()}`,
      comment ? `\n*Comment:*\n>${comment}` : "",
    ]
      .filter(Boolean)
      .join("\n");

    const response = await fetch("https://slack.com/api/chat.postMessage", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        channel: SERVER_ENV.SLACK_GTM_FEEDBACK_CHANNEL_ID,
        mrkdwn: true,
        text: message,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new ActionError(`Failed to send Slack message: ${errorText}`);
    }

    const data = await response.json();

    if (!data.ok) {
      throw new ActionError(`Slack API error: ${data.error}`);
    }

    return { success: true };
  });
