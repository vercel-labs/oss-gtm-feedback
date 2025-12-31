import { agent } from "@feedback/ai/agents";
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

  for (const requestItem of batch) {
    try {
      const embedding = await createRequestEmbedding(
        requestItem.title,
        requestItem.description,
        SERVER_ENV.OPENAI_API_KEY,
      );

      if (!embedding) {
        console.warn(
          `Failed to create embedding for request ${requestItem.id}`,
        );
        results.push({ requestId: requestItem.id, success: false });
        continue;
      }

      const similarResults = await findSimilarRequests(
        embedding,
        SERVER_ENV.UPSTASH_VECTOR_REST_URL,
        SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
        10,
        [requestItem.id],
      );

      if (similarResults.length === 0) {
        await redis.set(`related-request:${requestItem.id}`, {
          relatedRequestId: null,
          confidence: 0,
        } satisfies RelatedRequestMatch);
        results.push({ requestId: requestItem.id, success: true });
        continue;
      }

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
        await redis.set(`related-request:${requestItem.id}`, {
          relatedRequestId: null,
          confidence: 0,
        } satisfies RelatedRequestMatch);
        results.push({ requestId: requestItem.id, success: true });
        continue;
      }

      const agentResult = await agent.request.generate({
        mode: "find_related",
        requestId: requestItem.id,
        customerPain: `${requestItem.title}: ${requestItem.description}`,
        candidates: candidateRequests,
      });

      const output = agentResult.output;
      if (output.type !== "find_related") {
        throw new Error(`Expected find_related output, got ${output.type}`);
      }

      const matchData: RelatedRequestMatch = {
        relatedRequestId: output.relatedRequestId || null,
        confidence: output.confidence,
        reason: output.reason,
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
      await redis.set(`related-request:${requestItem.id}`, matchData);

      results.push({
        requestId: requestItem.id,
        success: true,
      });
    } catch (error) {
      console.error(
        `Error processing related request for ${requestItem.id}:`,
        error,
      );
      results.push({ requestId: requestItem.id, success: false });
    }
  }

  return results;
}
