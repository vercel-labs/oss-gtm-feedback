export async function reportSummary(
  results: Array<{ feedbackId: string; success: boolean }>,
) {
  "use step";

  const successCount = results.filter((r) => r.success).length;
  const errorCount = results.filter((r) => !r.success).length;

  console.log(
    `Related feedback search complete: ${successCount} succeeded, ${errorCount} failed out of ${results.length} total`,
  );

  if (errorCount > 0) {
    const failedIds = results
      .filter((r) => !r.success)
      .map((r) => r.feedbackId)
      .slice(0, 10);
    console.warn(`Failed feedback IDs (first 10): ${failedIds.join(", ")}`);
  }

  return {
    total: results.length,
    success: successCount,
    failed: errorCount,
  };
}
