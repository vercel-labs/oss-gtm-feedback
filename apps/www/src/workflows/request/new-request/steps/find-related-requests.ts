import { relatedRequestMatchingAgent } from "@feedback/ai/slack";
import {
  createRequestEmbedding,
  findSimilarRequests,
} from "@feedback/ai/embeddings";
import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";
import { eq } from "drizzle-orm";
import { SERVER_ENV } from "@/lib/env.server";
import { FatalError } from "workflow";

export async function findRelatedRequests(requestId: string) {
  "use step";

  try {
    // Check if Upstash Vector is configured
    if (
      !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
      !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
      !SERVER_ENV.OPENAI_API_KEY
    ) {
      console.warn(
        "Missing required environment variables, skipping related request search",
      );
      return;
    }

    // Get the new request details
    const newRequest = await db.query.requests.findFirst({
      where: (requests, { eq }) => eq(requests.id, requestId),
      columns: {
        id: true,
        title: true,
        description: true,
        areaIds: true,
      },
    });

    if (!newRequest) {
      throw new FatalError(
        `Request ${requestId} not found, skipping related request search`,
      );
    }

    // Create embedding for the new request
    const embedding = await createRequestEmbedding(
      newRequest.title,
      newRequest.description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      throw new Error(
        `Failed to create embedding for request ${requestId}, skipping related request search`,
      );
    }

    // Search for similar requests using embeddings (top 10 candidates)
    const similarResults = await findSimilarRequests(
      embedding,
      SERVER_ENV.UPSTASH_VECTOR_REST_URL,
      SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN,
      10,
      [requestId],
    );

    if (similarResults.length === 0) {
      console.log(`No similar requests found for ${requestId}`);
      return;
    }

    // Get full details of candidate requests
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
      console.log(`No candidate requests found for ${requestId}`);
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

    // Format product areas for new request
    const newRequestAreas = newRequest.areaIds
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
      prompt: `New Request:
Title: ${newRequest.title}
Description: ${newRequest.description}
Product Areas: ${newRequestAreas || "None"}

Candidate Related Requests:
${candidateRequestsFormatted.join("\n\n")}`,
    });

    const result = matchResult.output;

    // Only save if confidence meets threshold
    if (result.relatedRequestId && result.confidence >= 0.8) {
      // Update request record with related request ID
      await db
        .update(requests)
        .set({ relatedRequestId: result.relatedRequestId })
        .where(eq(requests.id, requestId));

      console.log(
        `Linked request ${requestId} to related request ${result.relatedRequestId} (confidence: ${result.confidence})`,
      );
    } else {
      console.log(
        `No related request found for ${requestId} (confidence: ${result.confidence || "N/A"})`,
      );
    }
  } catch (error) {
    // Don't fail the workflow if related request search fails
    console.error(`Error finding related request for ${requestId}:`, error);
  }
}
