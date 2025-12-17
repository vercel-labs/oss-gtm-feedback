import { agent } from "@feedback/ai/agents";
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

  const result = await agent.request.generate({
    mode: "create",
    customerPain,
    productAreas,
  });

  const output = result.output;
  if (output.type !== "create") {
    throw new Error(`Expected create output, got ${output.type}`);
  }

  const slug = output.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const [newRequest] = await db
    .insert(requests)
    .values({
      title: output.title,
      description: output.description,
      creator: SYSTEM_USER_ID,
      slug,
      areaIds: output.areaIds,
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
