import { relatedFeedbackMatchingAgent } from "@feedback/ai/slack";
import {
  createFeedbackEmbedding,
  findSimilarFeedback,
} from "@feedback/ai/embeddings";
import { db } from "@feedback/db";
import { redis } from "@feedback/redis";
import { SERVER_ENV } from "@/lib/env.server";

type FeedbackItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export type RelatedFeedbackMatch = {
  relatedFeedbackId: string | null;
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

export async function processBatchRelatedFeedback(
  batch: FeedbackItem[],
): Promise<Array<{ feedbackId: string; success: boolean }>> {
  "use step";

  if (
    !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
    !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
    !SERVER_ENV.OPENAI_API_KEY
  ) {
    console.warn(
      "Missing required environment variables, skipping batch processing",
    );
    return batch.map((item) => ({ feedbackId: item.id, success: false }));
  }

  const results: Array<{ feedbackId: string; success: boolean }> = [];

  for (const feedback of batch) {
    try {
      // Create embedding for the feedback
      const embedding = await createFeedbackEmbedding(
        feedback.title,
        feedback.description,
        SERVER_ENV.OPENAI_API_KEY,
      );

      if (!embedding) {
        console.warn(`Failed to create embedding for feedback ${feedback.id}`);
        results.push({ feedbackId: feedback.id, success: false });
        continue;
      }

      // Search for similar feedback using embeddings (top 10 candidates)
      const similarResults = await findSimilarFeedback(
        embedding,
        SERVER_ENV.UPSTASH_VECTOR_REST_URL,
        SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
        10,
        [feedback.id],
      );

      if (similarResults.length === 0) {
        // Store null match to indicate no matches found
        await redis.set(`related-feedback:${feedback.id}`, {
          relatedFeedbackId: null,
          confidence: 0,
        } satisfies RelatedFeedbackMatch);
        results.push({ feedbackId: feedback.id, success: true });
        continue;
      }

      // Get full details of candidate feedback items
      const candidateIds = similarResults.map((r) => r.id);
      const candidateFeedback = await db.query.feedback.findMany({
        where: (feedback, { inArray }) => inArray(feedback.id, candidateIds),
        columns: {
          id: true,
          title: true,
          description: true,
          areaIds: true,
        },
      });

      if (candidateFeedback.length === 0) {
        await redis.set(`related-feedback:${feedback.id}`, {
          relatedFeedbackId: null,
          confidence: 0,
        } satisfies RelatedFeedbackMatch);
        results.push({ feedbackId: feedback.id, success: true });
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

      // Format product areas for feedback
      const feedbackAreas = feedback.areaIds
        .map((areaId) => areaMap.get(areaId))
        .filter(Boolean)
        .join(", ");

      // Format candidate feedback for AI agent
      const candidateFeedbackFormatted = candidateFeedback.map((item) => {
        const candidateAreas = item.areaIds
          .map((areaId) => areaMap.get(areaId))
          .filter(Boolean)
          .join(", ");

        return `- ID: ${item.id}
  Title: ${item.title}
  Description: ${item.description}
  Product Areas: ${candidateAreas || "None"}`;
      });

      // Use AI agent to confirm the best related feedback match
      const matchResult = await relatedFeedbackMatchingAgent.generate({
        prompt: `New Feedback Item:
Title: ${feedback.title}
Description: ${feedback.description}
Product Areas: ${feedbackAreas || "None"}

Candidate Related Feedback Items:
${candidateFeedbackFormatted.join("\n\n")}`,
      });

      const result = matchResult.output;

      // Store result in Redis (regardless of confidence threshold)
      const matchData: RelatedFeedbackMatch = {
        relatedFeedbackId: result.relatedFeedbackId || null,
        confidence: result.confidence,
        reason: result.reason,
        candidates: candidateFeedback.map((item) => {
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
      await redis.set(`related-feedback:${feedback.id}`, matchData);

      results.push({
        feedbackId: feedback.id,
        success: true,
      });
    } catch (error) {
      console.error(
        `Error processing related feedback for ${feedback.id}:`,
        error,
      );
      results.push({ feedbackId: feedback.id, success: false });
    }
  }

  return results;
}
