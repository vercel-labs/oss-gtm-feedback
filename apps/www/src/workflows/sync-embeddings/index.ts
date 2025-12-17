import { sleep } from "workflow";
import { SERVER_ENV } from "@/lib/env.server";
import { getAllRequests } from "../shared/get-all-requests";
import { processBatchEmbeddings } from "./steps/process-batch-embeddings";
import { reportSyncSummary } from "./steps/report-sync-summary";

export async function syncEmbeddingsWorkflow() {
  "use workflow";

  if (
    !SERVER_ENV.UPSTASH_VECTOR_REST_URL ||
    !SERVER_ENV.UPSTASH_VECTOR_REST_TOKEN
  ) {
    console.warn("Upstash Vector not configured, skipping embedding sync");
    return;
  }

  const allRequests = await getAllRequests();
  console.log(`Found ${allRequests.length} requests to sync`);

  if (allRequests.length === 0) {
    console.log("No requests to sync");
    return { success: false, message: "No requests to sync" };
  }

  // Step 2: Process embeddings in batches using embedMany
  const batchSize = 100; // Larger batches since embedMany handles chunking automatically
  const batches: Array<typeof allRequests> = [];
  for (let i = 0; i < allRequests.length; i += batchSize) {
    batches.push(allRequests.slice(i, i + batchSize));
  }

  console.log(
    `Processing ${batches.length} batches of up to ${batchSize} items each`,
  );

  const results: Array<{ success: boolean; requestId: string }> = [];

  // Process each batch sequentially
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    console.log(
      `Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} items)`,
    );

    // Process entire batch using embedMany
    const batchResults = await processBatchEmbeddings(batch);
    results.push(...batchResults);

    // Small delay between batches to avoid rate limiting
    if (batchIndex < batches.length - 1) {
      await sleep("100ms");
    }
  }

  // Step 3: Report summary
  await reportSyncSummary(results);
}
