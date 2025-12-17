import {
  createFeedbackEmbedding,
  updateFeedbackEmbedding,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";

type Args = {
  feedbackId: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function updateFeedbackWorkflow(args: Args) {
  "use workflow";

  // Update embedding if title or description changed
  await updateFeedbackEmbeddingStep(
    args.feedbackId,
    args.title,
    args.description,
    args.areaIds,
  );
}

export async function updateFeedbackEmbeddingStep(
  feedbackId: string,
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
    const embedding = await createFeedbackEmbedding(
      title,
      description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      console.warn(`Failed to create embedding for feedback ${feedbackId}`);
      return;
    }

    const updated = await updateFeedbackEmbedding(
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

    if (!updated) {
      console.warn(`Failed to update embedding for feedback ${feedbackId}`);
    }
  } catch (error) {
    // Don't fail the workflow if embedding update fails
    console.error(
      `Failed to update embedding for feedback ${feedbackId}:`,
      error,
    );
  }
}
