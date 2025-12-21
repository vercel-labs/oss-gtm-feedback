/** biome-ignore-all lint/style/noNonNullAssertion: Required for environment variables that are checked before use */
import { semanticSearchAgent } from "@feedback/ai/slack";
import {
  createRequestEmbedding,
  findSimilarRequests,
} from "@feedback/ai/embeddings";
import { SERVER_ENV } from "@/lib/env.server";

type RequestItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function semanticSearchRequests(
  query: string,
  allRequests: RequestItem[],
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

  let candidateRequests: RequestItem[];

  if (embeddingsConfigured) {
    // Use embeddings + vector search approach
    // Create embedding for the query
    const embedding = await createRequestEmbedding(
      query,
      "", // Query doesn't have a separate description
      SERVER_ENV.OPENAI_API_KEY!,
    );

    if (!embedding) {
      console.warn(
        "Failed to create embedding, falling back to AI-only approach",
      );
      // Fallback to AI-only approach
      candidateRequests = allRequests;
    } else {
      // Search for similar requests using embeddings (top 50-100 candidates)
      const similarResults = await findSimilarRequests(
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

      // Get full details of candidate request items from the provided list
      const candidateIds = similarResults.map((r) => r.id);
      candidateRequests = allRequests.filter((item) =>
        candidateIds.includes(item.id),
      );
    }
  } else {
    // Fallback to AI-only approach (use all requests)
    console.warn(
      "Embeddings not configured, using AI-only approach (may be slow with many requests)",
    );
    candidateRequests = allRequests;
  }

  if (candidateRequests.length === 0) {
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

Available Requests:
${candidateRequests.map((item) => `- ID: ${item.id}\n  Title: ${item.title}\n  Description: ${item.description}`).join("\n\n")}`,
  });

  // Enrich matches with full request data and ensure proper ordering
  const matches = result.output.matches
    .map((match) => {
      const requestItem = candidateRequests.find(
        (item) => item.id === match.requestId,
      );
      if (!requestItem) {
        return null;
      }
      return {
        requestId: match.requestId,
        title: requestItem.title,
        description: requestItem.description,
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
