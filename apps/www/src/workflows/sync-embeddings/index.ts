import { sleep } from "workflow";
import { SERVER_ENV } from "@/lib/env.server";
import { getAllFeedbackItems } from "../shared/get-all-feedback-items";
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

  const allFeedback = await getAllFeedbackItems();
  console.log(`Found ${allFeedback.length} feedback items to sync`);

  if (allFeedback.length === 0) {
    console.log("No feedback items to sync");
    return { success: false, message: "No feedback items to sync" };
  }

  // Step 2: Process embeddings in batches using embedMany
  const batchSize = 100; // Larger batches since embedMany handles chunking automatically
  const batches: Array<typeof allFeedback> = [];
  for (let i = 0; i < allFeedback.length; i += batchSize) {
    batches.push(allFeedback.slice(i, i + batchSize));
  }

  console.log(
    `Processing ${batches.length} batches of up to ${batchSize} items each`,
  );

  const results: Array<{ success: boolean; feedbackId: string }> = [];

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
