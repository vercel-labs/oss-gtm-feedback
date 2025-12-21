import { sleep } from "workflow";
import { SERVER_ENV } from "@/lib/env.server";
import { getAllRequests } from "../shared/get-all-requests";
import { processBatchRelatedRequests } from "./steps/process-batch-related-requests";
import { reportSummary } from "./steps/report-summary";

export async function findAllRelatedRequestsWorkflow() {
  "use workflow";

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

  const allRequests = await getAllRequests();
  console.log(`Found ${allRequests.length} requests to process`);

  if (allRequests.length === 0) {
    console.log("No requests to process");
    return { success: false, message: "No requests to process" };
  }

  // Process in batches to avoid overwhelming the system
  const batchSize = 10; // Smaller batches since each item requires AI agent call
  const batches: Array<typeof allRequests> = [];
  for (let i = 0; i < allRequests.length; i += batchSize) {
    batches.push(allRequests.slice(i, i + batchSize));
  }

  console.log(
    `Processing ${batches.length} batches of up to ${batchSize} items each`,
  );

  const results: Array<{ requestId: string; success: boolean }> = [];

  // Process each batch sequentially
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    console.log(
      `Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} items)`,
    );

    const batchResults = await processBatchRelatedRequests(batch);
    results.push(...batchResults);

    // Small delay between batches to avoid rate limiting
    if (batchIndex < batches.length - 1) {
      await sleep("500ms");
    }
  }

  await reportSummary(results);
}
