import {
  createRequestEmbedding,
  updateRequestEmbedding,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";

type Args = {
  requestId: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function updateRequestWorkflow(args: Args) {
  "use workflow";

  // Update embedding if title or description changed
  await updateRequestEmbeddingStep(
    args.requestId,
    args.title,
    args.description,
    args.areaIds,
  );
}

export async function updateRequestEmbeddingStep(
  requestId: string,
  title: string,
  description: string,
  areaIds: string[],
) {
  "use step";

  if (
    !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
    !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
    !SERVER_ENV.OPENAI_API_KEY
  ) {
    console.warn(
      "Missing required environment variables, skipping embedding update",
    );
    return;
  }

  try {
    const embedding = await createRequestEmbedding(
      title,
      description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      console.warn(`Failed to create embedding for request ${requestId}`);
      return;
    }

    const updated = await updateRequestEmbedding(
      requestId,
      embedding,
      SERVER_ENV.UPSTASH_VECTOR_REST_URL,
      SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
      {
        title,
        description,
        areaIds,
      },
    );

    if (!updated) {
      console.warn(`Failed to update embedding for request ${requestId}`);
    }
  } catch (error) {
    // Don't fail the workflow if embedding update fails
    console.error(
      `Failed to update embedding for request ${requestId}:`,
      error,
    );
  }
}
