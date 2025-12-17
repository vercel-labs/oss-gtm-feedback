import { sleep } from "workflow";
import { SERVER_ENV } from "@/lib/env.server";
import { getAllFeedbackItems } from "../shared/get-all-feedback-items";
import { processBatchRelatedFeedback } from "./steps/process-batch-related-feedback";
import { reportSummary } from "./steps/report-summary";

export async function findAllRelatedFeedbackWorkflow() {
  "use workflow";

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

  const allFeedback = await getAllFeedbackItems();
  console.log(`Found ${allFeedback.length} feedback items to process`);

  if (allFeedback.length === 0) {
    console.log("No feedback items to process");
    return { success: false, message: "No feedback items to process" };
  }

  // Process in batches to avoid overwhelming the system
  const batchSize = 10; // Smaller batches since each item requires AI agent call
  const batches: Array<typeof allFeedback> = [];
  for (let i = 0; i < allFeedback.length; i += batchSize) {
    batches.push(allFeedback.slice(i, i + batchSize));
  }

  console.log(
    `Processing ${batches.length} batches of up to ${batchSize} items each`,
  );

  const results: Array<{ feedbackId: string; success: boolean }> = [];

  // Process each batch sequentially
  for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
    const batch = batches[batchIndex];
    console.log(
      `Processing batch ${batchIndex + 1}/${batches.length} (${batch.length} items)`,
    );

    const batchResults = await processBatchRelatedFeedback(batch);
    results.push(...batchResults);

    // Small delay between batches to avoid rate limiting
    if (batchIndex < batches.length - 1) {
      await sleep("500ms");
    }
  }

  await reportSummary(results);
}
