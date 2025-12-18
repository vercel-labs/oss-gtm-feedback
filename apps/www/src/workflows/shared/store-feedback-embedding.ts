import {
  createFeedbackEmbedding,
  storeFeedbackEmbedding,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";

export async function storeFeedbackEmbeddingStep(
  feedbackId: string,
  title: string,
  description: string,
  areaIds: string[],
) {
  "use step";

  // Skip if Upstash Vector is not configured
  if (
    !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
    !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
    !SERVER_ENV.OPENAI_API_KEY
  ) {
    console.warn(
      "Missing required environment variables, skipping embedding storage",
    );
    return;
  }

  try {
    const embedding = await createFeedbackEmbedding(
      title,
      description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      console.warn(`Failed to create embedding for feedback ${feedbackId}`);
      return;
    }

    const stored = await storeFeedbackEmbedding(
      feedbackId,
      embedding,
      SERVER_ENV.UPSTASH_VECTOR_REST_URL,
      SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
      {
        title,
        description,
        areaIds,
      },
    );

    if (!stored) {
      console.warn(`Failed to store embedding for feedback ${feedbackId}`);
    }
    return stored;
  } catch (error) {
    // Don't fail the workflow if embedding storage fails
    console.error(
      `Failed to store embedding for feedback ${feedbackId}:`,
      error,
    );
  }
}
