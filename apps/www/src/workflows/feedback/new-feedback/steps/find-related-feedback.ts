import { relatedFeedbackMatchingAgent } from "@feedback/ai/slack";
import {
  createFeedbackEmbedding,
  findSimilarFeedback,
} from "@feedback/ai/embeddings";
import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";
import { eq } from "drizzle-orm";
import { SERVER_ENV } from "@/lib/env.server";
import { FatalError } from "workflow";

export async function findRelatedFeedback(feedbackId: string) {
  "use step";

  try {
    // Check if Upstash Vector is configured
    if (
      !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
      !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
      !SERVER_ENV.OPENAI_API_KEY
    ) {
      console.warn(
        "Missing required environment variables, skipping related feedback search",
      );
      return;
    }

    // Get the new feedback item details
    const newFeedback = await db.query.feedback.findFirst({
      where: (feedback, { eq }) => eq(feedback.id, feedbackId),
      columns: {
        id: true,
        title: true,
        description: true,
        areaIds: true,
      },
    });

    if (!newFeedback) {
      throw new FatalError(
        `Feedback ${feedbackId} not found, skipping related feedback search`,
      );
    }

    // Create embedding for the new feedback
    const embedding = await createFeedbackEmbedding(
      newFeedback.title,
      newFeedback.description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      throw new Error(
        `Failed to create embedding for feedback ${feedbackId}, skipping related feedback search`,
      );
    }

    // Search for similar feedback using embeddings (top 10 candidates)
    const similarResults = await findSimilarFeedback(
      embedding,
      SERVER_ENV.UPSTASH_VECTOR_REST_URL,
      SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
      10,
      [feedbackId],
    );

    if (similarResults.length === 0) {
      console.log(`No similar feedback found for ${feedbackId}`);
      return;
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
      console.log(`No candidate feedback found for ${feedbackId}`);
      return;
    }

    // Get all product areas for context
    const allAreas = await db.query.areas.findMany({
      columns: {
        id: true,
        name: true,
      },
    });

    const areaMap = new Map(allAreas.map((area) => [area.id, area.name]));

    // Format product areas for new feedback
    const newFeedbackAreas = newFeedback.areaIds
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
Title: ${newFeedback.title}
Description: ${newFeedback.description}
Product Areas: ${newFeedbackAreas || "None"}

Candidate Related Feedback Items:
${candidateFeedbackFormatted.join("\n\n")}`,
    });

    const result = matchResult.output;

    // Only save if confidence meets threshold
    if (result.relatedFeedbackId && result.confidence >= 0.8) {
      // Update feedback record with related feedback ID
      await db
        .update(feedback)
        .set({ relatedFeedbackId: result.relatedFeedbackId })
        .where(eq(feedback.id, feedbackId));

      console.log(
        `Linked feedback ${feedbackId} to related feedback ${result.relatedFeedbackId} (confidence: ${result.confidence})`,
      );
    } else {
      console.log(
        `No related feedback found for ${feedbackId} (confidence: ${result.confidence || "N/A"})`,
      );
    }
  } catch (error) {
    // Don't fail the workflow if related feedback search fails
    console.error(`Error finding related feedback for ${feedbackId}:`, error);
  }
}
