import { relatedRequestMatchingAgent } from "@feedback/ai/slack";
import {
  createRequestEmbedding,
  findSimilarRequests,
} from "@feedback/ai/embeddings";
import { db } from "@feedback/db";
import { redis } from "@feedback/redis";
import { SERVER_ENV } from "@/lib/env.server";

type RequestItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export type RelatedRequestMatch = {
  relatedRequestId: string | null;
  confidence: number;
  reason?: string;
  candidates?: Array<{
    id: string;
    title: string;
    description: string;
    similarityScore: number;
    areaIds: string[];
  }>;
};

export async function processBatchRelatedRequests(
  batch: RequestItem[],
): Promise<Array<{ requestId: string; success: boolean }>> {
  "use step";

  if (
    !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
    !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
    !SERVER_ENV.OPENAI_API_KEY
  ) {
    console.warn(
      "Missing required environment variables, skipping batch processing",
    );
    return batch.map((item) => ({ requestId: item.id, success: false }));
  }

  const results: Array<{ requestId: string; success: boolean }> = [];

  for (const request of batch) {
    try {
      // Create embedding for the request
      const embedding = await createRequestEmbedding(
        request.title,
        request.description,
        SERVER_ENV.OPENAI_API_KEY,
      );

      if (!embedding) {
        console.warn(`Failed to create embedding for request ${request.id}`);
        results.push({ requestId: request.id, success: false });
        continue;
      }

      // Search for similar requests using embeddings (top 10 candidates)
      const similarResults = await findSimilarRequests(
        embedding,
        SERVER_ENV.UPSTASH_VECTOR_REST_URL,
        SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
        10,
        [request.id],
      );

      if (similarResults.length === 0) {
        // Store null match to indicate no matches found
        await redis.set(`related-request:${request.id}`, {
          relatedRequestId: null,
          confidence: 0,
        } satisfies RelatedRequestMatch);
        results.push({ requestId: request.id, success: true });
        continue;
      }

      // Get full details of candidate request items
      const candidateIds = similarResults.map((r) => r.id);
      const candidateRequests = await db.query.requests.findMany({
        where: (requests, { inArray }) => inArray(requests.id, candidateIds),
        columns: {
          id: true,
          title: true,
          description: true,
          areaIds: true,
        },
      });

      if (candidateRequests.length === 0) {
        await redis.set(`related-request:${request.id}`, {
          relatedRequestId: null,
          confidence: 0,
        } satisfies RelatedRequestMatch);
        results.push({ requestId: request.id, success: true });
        continue;
      }

      // Get all product areas for context
      const allAreas = await db.query.areas.findMany({
        columns: {
          id: true,
          name: true,
        },
      });

      const areaMap = new Map(allAreas.map((area) => [area.id, area.name]));

      // Format product areas for request
      const requestAreas = request.areaIds
        .map((areaId) => areaMap.get(areaId))
        .filter(Boolean)
        .join(", ");

      // Format candidate requests for AI agent
      const candidateRequestsFormatted = candidateRequests.map((item) => {
        const candidateAreas = item.areaIds
          .map((areaId) => areaMap.get(areaId))
          .filter(Boolean)
          .join(", ");

        return `- ID: ${item.id}
  Title: ${item.title}
  Description: ${item.description}
  Product Areas: ${candidateAreas || "None"}`;
      });

      // Use AI agent to confirm the best related request match
      const matchResult = await relatedRequestMatchingAgent.generate({
        prompt: `New Feature Request:
Title: ${request.title}
Description: ${request.description}
Product Areas: ${requestAreas || "None"}

Candidate Related Feature Requests:
${candidateRequestsFormatted.join("\n\n")}`,
      });

      const result = matchResult.output;

      // Store result in Redis (regardless of confidence threshold)
      const matchData: RelatedRequestMatch = {
        relatedRequestId: result.relatedRequestId || null,
        confidence: result.confidence,
        reason: result.reason,
        candidates: candidateRequests.map((item) => {
          const similarity = similarResults.find((r) => r.id === item.id);
          return {
            id: item.id,
            title: item.title,
            description: item.description,
            similarityScore: similarity?.score || 0,
            areaIds: item.areaIds,
          };
        }),
      };
      await redis.set(`related-request:${request.id}`, matchData);

      results.push({
        requestId: request.id,
        success: true,
      });
    } catch (error) {
      console.error(
        `Error processing related request for ${request.id}:`,
        error,
      );
      results.push({ requestId: request.id, success: false });
    }
  }

  return results;
}
