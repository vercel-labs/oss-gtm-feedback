export async function reportSyncSummary(
  results: Array<{ success: boolean; requestId: string }>,
) {
  "use step";

  const successCount = results.filter((r) => r.success).length;
  const errorCount = results.filter((r) => !r.success).length;

  console.log(
    `Embedding sync complete: ${successCount} succeeded, ${errorCount} failed out of ${results.length} total`,
  );

  if (errorCount > 0) {
    const failedIds = results
      .filter((r) => !r.success)
      .map((r) => r.requestId)
      .slice(0, 10); // Log first 10 failed IDs
    console.warn(`Failed request IDs (first 10): ${failedIds.join(", ")}`);
  }

  return {
    total: results.length,
    success: successCount,
    failed: errorCount,
  };
}
