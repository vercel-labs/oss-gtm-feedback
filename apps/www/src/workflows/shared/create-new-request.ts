import { requestCreatorAgent } from "@feedback/ai/slack";
import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";
import { SERVER_ENV } from "@/lib/env.server";
import { storeRequestEmbeddingStep } from "./store-request-embedding";

const SYSTEM_USER_ID = SERVER_ENV.SYSTEM_USER_ID;

export async function createNewRequestFromCustomerPain({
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
  const result = await requestCreatorAgent.generate({
    prompt: `Customer Pain: ${customerPain}

Available Product Areas:
${productAreas.map((area) => `- ID: ${area.id}\n  Name: ${area.name}`).join("\n\n")}`,
  });

  const object = result.output;

  const slug = object.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const [newRequest] = await db
    .insert(requests)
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

  if (!newRequest) {
    throw new Error("Failed to create request");
  }

  // Don't auto-follow request since the agent is the creator

  await storeRequestEmbeddingStep(
    newRequest.id,
    newRequest.title,
    newRequest.description,
    newRequest.areaIds,
  );

  return newRequest;
}
