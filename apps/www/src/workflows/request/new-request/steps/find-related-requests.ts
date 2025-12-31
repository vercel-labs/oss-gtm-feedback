import { agent } from "@feedback/ai/agents";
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
    if (
      !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
      !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN ||
      !SERVER_ENV.OPENAI_API_KEY
    ) {
      console.warn(
        "Missing required environment variables, skipping related requests search",
      );
      return;
    }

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
        `Request ${requestId} not found, skipping related requests search`,
      );
    }

    const embedding = await createRequestEmbedding(
      newRequest.title,
      newRequest.description,
      SERVER_ENV.OPENAI_API_KEY,
    );

    if (!embedding) {
      throw new Error(
        `Failed to create embedding for request ${requestId}, skipping related requests search`,
      );
    }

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

    const result = await agent.request.generate({
      mode: "find_related",
      requestId,
      customerPain: `${newRequest.title}: ${newRequest.description}`,
      candidates: candidateRequests,
    });

    const output = result.output;
    if (output.type !== "find_related") {
      throw new Error(`Expected find_related output, got ${output.type}`);
    }

    if (output.relatedRequestId && output.confidence >= 0.8) {
      await db
        .update(requests)
        .set({ relatedRequestId: output.relatedRequestId })
        .where(eq(requests.id, requestId));

      console.log(
        `Linked request ${requestId} to related request ${output.relatedRequestId} (confidence: ${output.confidence})`,
      );
    } else {
      console.log(
        `No related request found for ${requestId} (confidence: ${output.confidence || "N/A"})`,
      );
    }
  } catch (error) {
    console.error(`Error finding related request for ${requestId}:`, error);
  }
}
