import { SERVER_ENV } from "@/lib/env.server";

import { getAllProductAreas } from "../shared/get-all-product-areas";
import { generateAreaInsightsStep } from "./steps/generate-area-insights";

/**
 * Workflow to regenerate area insights for all product areas.
 * Triggered by the daily cron job at 8am ET.
 */
export async function generateAllAreaInsightsWorkflow() {
  "use workflow";

  console.log("[Area Insights Cron] Starting daily insights regeneration...");

  const areas = await getAllProductAreas();
  const areasWithSlugs = areas.filter(
    (area): area is typeof area & { slug: string } =>
      typeof area.slug === "string" && area.slug.length > 0,
  );

  console.log(
    `[Area Insights Cron] Found ${areasWithSlugs.length} areas with slugs (out of ${areas.length} total)`,
  );

  if (areasWithSlugs.length === 0) {
    console.log("[Area Insights Cron] No areas to process, exiting.");
    return {
      status: "success",
      processedCount: 0,
      failedSlugs: [],
    };
  }

  const userId = SERVER_ENV.SYSTEM_USER_ID;
  const results = await Promise.all(
    areasWithSlugs.map(async (area) => {
      try {
        const result = await generateAreaInsightsStep({
          slug: area.slug,
          userId,
        });
        console.log(
          `[Area Insights Cron] ${area.slug}: ${result.success ? "success" : "failed"} (${result.durationMs}ms)`,
        );
        return result;
      } catch (error) {
        console.error(
          `[Area Insights Cron] Unexpected error for ${area.slug}:`,
          error,
        );
        return {
          success: false,
          slug: area.slug,
          hasOpenRequests: false,
          durationMs: 0,
          error: error instanceof Error ? error.message : "Unknown error",
        };
      }
    }),
  );

  const successful = results.filter((r) => r.success);
  const failed = results.filter((r) => !r.success);

  console.log(
    `[Area Insights Cron] Complete: ${successful.length} succeeded, ${failed.length} failed`,
  );

  if (failed.length > 0) {
    console.log(
      `[Area Insights Cron] Failed slugs: ${failed.map((r) => r.slug).join(", ")}`,
    );
  }

  return {
    status: "success",
    processedCount: successful.length,
    failedSlugs: failed.map((r) => r.slug),
  };
}
