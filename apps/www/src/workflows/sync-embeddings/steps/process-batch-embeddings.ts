import {
  createFeedbackEmbeddings,
  storeFeedbackEmbeddings,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";
import { FatalError } from "workflow";

type FeedbackItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function processBatchEmbeddings(
  batch: FeedbackItem[],
): Promise<Array<{ success: boolean; feedbackId: string }>> {
  "use step";

  const url = SERVER_ENV.UPSTASH_VECTOR_REST_URL;
  const token = SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN;
  const apiKey = SERVER_ENV.OPENAI_API_KEY;

  if (!url || !token || !apiKey) {
    console.warn(
      "Missing required environment variables, skipping batch embedding processing",
    );
    return batch.map((item) => ({ success: false, feedbackId: item.id }));
  }

  try {
    // Create embeddings for all items in batch using embedMany
    const embeddings = await createFeedbackEmbeddings(
      batch.map((item) => ({
        title: item.title,
        description: item.description,
      })),
      apiKey,
    );

    if (!embeddings) {
      // Critical error: failed to create embeddings entirely
      // This should fail the step/workflow
      throw new FatalError(
        `Failed to create embeddings for batch of ${batch.length} items`,
      );
    }

    if (embeddings.length !== batch.length) {
      // Partial failure: some embeddings created but not all
      console.error(
        `Expected ${batch.length} embeddings, got ${embeddings.length}`,
      );
      return batch.map((item) => ({ success: false, feedbackId: item.id }));
    }

    // Store all embeddings in batch
    const itemsToStore = batch.map((item, index) => ({
      feedbackId: item.id,
      embedding: embeddings[index],
      metadata: {
        title: item.title,
        description: item.description,
        areaIds: item.areaIds,
      },
    }));

    const successfulIds = await storeFeedbackEmbeddings(
      itemsToStore,
      url,
      token,
    );

    if (successfulIds.size !== batch.length) {
      console.warn(
        `Stored ${successfulIds.size} out of ${batch.length} embeddings`,
      );
    }

    return batch.map((item) => ({
      success: successfulIds.has(item.id),
      feedbackId: item.id,
    }));
  } catch (error) {
    // Re-throw FatalError to let it propagate and fail the workflow
    if (error instanceof FatalError) {
      throw error;
    }
    // For other errors, return batch of failures (graceful degradation)
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(
      `Error processing batch embeddings (${batch.length} items):`,
      errorMessage,
    );
    return batch.map((item) => ({ success: false, feedbackId: item.id }));
  }
}
