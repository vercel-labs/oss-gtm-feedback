import { feedbackCreatorAgent } from "@feedback/ai/slack";
import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";
import { SERVER_ENV } from "@/lib/env.server";
import { storeFeedbackEmbeddingStep } from "./store-feedback-embedding";

const SYSTEM_USER_ID = SERVER_ENV.SYSTEM_USER_ID;

export async function createNewFeedbackFromCustomerPain({
  customerPain,
  productAreas,
  metadata,
}: {
  customerPain: string;
  productAreas: Array<{ id: string; name: string }>;
  metadata?: Record<string, unknown>;
}) {
  "use step";

  // Use AI to generate title, description, and assign product areas
  const result = await feedbackCreatorAgent.generate({
    prompt: `Customer Pain: ${customerPain}

Available Product Areas:
${productAreas.map((area) => `- ID: ${area.id}\n  Name: ${area.name}`).join("\n\n")}`,
  });

  const object = result.output;

  const slug = object.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const [newFeedback] = await db
    .insert(feedback)
    .values({
      title: object.title,
      description: object.description,
      creator: SYSTEM_USER_ID,
      slug,
      areaIds: object.areaIds,
      metadata: metadata || null,
    })
    .returning()
    .then((rows) => rows);

  if (!newFeedback) {
    throw new Error("Failed to create feedback item");
  }

  // Don't auto-follow feedback since the agent is the creator

  await storeFeedbackEmbeddingStep(
    newFeedback.id,
    newFeedback.title,
    newFeedback.description,
    newFeedback.areaIds,
  );

  return newFeedback;
}
