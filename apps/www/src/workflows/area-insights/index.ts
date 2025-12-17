import { createLogger } from "@feedback/config/logger";
import { SERVER_ENV } from "@/lib/env.server";

import { getAllProductAreas } from "../shared/get-all-product-areas";
import { generateAreaInsightsStep } from "./steps/generate-area-insights";

const logger = createLogger("area-insights-cron");

/**
 * Workflow to regenerate area insights for all product areas.
 * Triggered by the daily cron job at 8am ET.
 */
export async function generateAllAreaInsightsWorkflow() {
  "use workflow";

  logger.info("Starting daily insights regeneration...");

  const areas = await getAllProductAreas();
  const areasWithSlugs = areas.filter(
    (area): area is typeof area & { slug: string } =>
      typeof area.slug === "string" && area.slug.length > 0,
  );

  logger.info("Found areas to process", {
    withSlugs: areasWithSlugs.length,
    total: areas.length,
  });

  if (areasWithSlugs.length === 0) {
    logger.info("No areas to process, exiting.");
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
        logger.info(`Processed area: ${area.slug}`, {
          success: result.success,
          durationMs: result.durationMs,
        });
        return result;
      } catch (error) {
        logger.error(`Unexpected error for ${area.slug}`, {
          error: error instanceof Error ? error.message : "Unknown error",
        });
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

  logger.info("Insights regeneration complete", {
    succeeded: successful.length,
    failed: failed.length,
  });

  if (failed.length > 0) {
    logger.warn("Some areas failed", {
      failedSlugs: failed.map((r) => r.slug),
    });
  }

  return {
    status: "success",
    processedCount: successful.length,
    failedSlugs: failed.map((r) => r.slug),
  };
}
