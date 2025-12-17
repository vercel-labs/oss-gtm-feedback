/** biome-ignore-all lint/style/noNonNullAssertion: Required for environment variables that are checked before use */
import { semanticSearchAgent } from "@feedback/ai/slack";
import {
  createFeedbackEmbedding,
  findSimilarFeedback,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";

type FeedbackItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function semanticSearchFeedback(
  query: string,
  allFeedbackItems: FeedbackItem[],
  options?: {
    context?: string;
  },
) {
  "use step";

  // Check if embeddings are configured
  const embeddingsConfigured =
    SERVER_ENV.UPSTASH_VECTOR_REST_URL &&
    SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN &&
    SERVER_ENV.OPENAI_API_KEY;

  let candidateFeedback: FeedbackItem[];

  if (embeddingsConfigured) {
    // Use embeddings + vector search approach
    // Create embedding for the query
    const embedding = await createFeedbackEmbedding(
      query,
      "", // Query doesn't have a separate description
      SERVER_ENV.OPENAI_API_KEY!,
    );

    if (!embedding) {
      console.warn(
        "Failed to create embedding, falling back to AI-only approach",
      );
      // Fallback to AI-only approach
      candidateFeedback = allFeedbackItems;
    } else {
      // Search for similar feedback using embeddings (top 50-100 candidates)
      const similarResults = await findSimilarFeedback(
        embedding,
        SERVER_ENV.UPSTASH_VECTOR_REST_URL!,
        SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN!,
        100, // Get top 100 candidates for AI to refine
        [],
      );

      if (similarResults.length === 0) {
        // No vector matches found, return empty results
        return {
          matches: [],
        };
      }

      // Get full details of candidate feedback items from the provided list
      const candidateIds = similarResults.map((r) => r.id);
      candidateFeedback = allFeedbackItems.filter((item) =>
        candidateIds.includes(item.id),
      );
    }
  } else {
    // Fallback to AI-only approach (use all feedback)
    console.warn(
      "Embeddings not configured, using AI-only approach (may be slow with many feedback items)",
    );
    candidateFeedback = allFeedbackItems;
  }

  if (candidateFeedback.length === 0) {
    return {
      matches: [],
    };
  }

  // Use AI agent to refine/rank candidates
  const contextPrompt = options?.context
    ? `\n\nContext: ${options.context}\n`
    : "";
  const result = await semanticSearchAgent.generate({
    prompt: `Search Query:
${query}${contextPrompt}

Available Feedback Items:
${candidateFeedback.map((item) => `- ID: ${item.id}\n  Title: ${item.title}\n  Description: ${item.description}`).join("\n\n")}`,
  });

  // Enrich matches with full feedback data and ensure proper ordering
  const matches = result.output.matches
    .map((match) => {
      const feedbackItem = candidateFeedback.find(
        (item) => item.id === match.feedbackId,
      );
      if (!feedbackItem) {
        return null;
      }
      return {
        feedbackId: match.feedbackId,
        title: feedbackItem.title,
        description: feedbackItem.description,
        confidence: match.confidence,
        reason: match.reason,
      };
    })
    .filter((match): match is NonNullable<typeof match> => match !== null)
    .sort((a, b) => b.confidence - a.confidence); // Sort by highest confidence first

  return {
    matches,
  };
}
