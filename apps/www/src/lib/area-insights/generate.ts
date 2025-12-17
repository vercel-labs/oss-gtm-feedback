import { NoObjectGeneratedError } from "@feedback/ai";
import { agent } from "@feedback/ai/agents";
import { createLogger } from "@feedback/config/logger";
import { redis } from "@feedback/redis";
import { db } from "@feedback/db";

const logger = createLogger("area-insights-generate");

const CACHE_TTL_SECONDS = 86400;

type CachedAreaInsightsReport = {
  areaId: string;
  slug: string;
  generatedAt: string;
  sections: unknown[];
  meta?: {
    durationMs: number;
    stepsUsed?: number;
    inputTokens?: number;
    outputTokens?: number;
    userId?: string;
    message?: string;
  };
};

export interface GenerateAreaInsightsResult {
  success: boolean;
  slug: string;
  hasOpenRequests: boolean;
  durationMs: number;
  report?: {
    areaId: string;
    slug: string;
    generatedAt: string;
    sections: unknown[];
    meta: {
      durationMs: number;
      stepsUsed?: number;
      inputTokens?: number;
      outputTokens?: number;
      cached?: boolean;
      userId: string;
      message?: string;
    };
  };
  error?: string;
}

export async function generateAndCacheAreaInsights({
  slug,
  userId,
}: {
  slug: string;
  userId: string;
}): Promise<GenerateAreaInsightsResult> {
  const startTime = Date.now();

  try {
    const area = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.slug, slug),
      columns: { id: true, name: true, slug: true },
    });

    if (!area) {
      return {
        success: false,
        slug,
        hasOpenRequests: false,
        durationMs: Date.now() - startTime,
        error: "Area not found",
      };
    }

    const result = await agent.analytics.generate({
      scope: { type: "area", slug },
    });

    const durationMs = Date.now() - startTime;

    if (result.output.sections.length === 0) {
      const emptyReport = {
        areaId: area.id,
        slug: area.slug,
        generatedAt: result.output.generatedAt,
        sections: [],
        meta: {
          message: "No open requests for this area",
          durationMs,
          userId,
        },
      };
      const dateStr = new Date().toISOString().split("T")[0];
      await redis.set(`area-insights:${slug}:${dateStr}`, emptyReport, {
        ex: CACHE_TTL_SECONDS,
      });
      return {
        success: true,
        slug,
        hasOpenRequests: false,
        durationMs,
        report: emptyReport,
      };
    }

    const report = {
      areaId: area.id,
      slug: area.slug,
      generatedAt: result.output.generatedAt,
      sections: result.output.sections,
      meta: {
        durationMs,
        stepsUsed: result.steps,
        inputTokens: result.usage?.inputTokens ?? 0,
        outputTokens: result.usage?.outputTokens ?? 0,
        cached: false,
        userId,
      },
    };

    const dateStr = new Date().toISOString().split("T")[0];
    await redis.set(
      `area-insights:${slug}:${dateStr}`,
      report as CachedAreaInsightsReport,
      { ex: CACHE_TTL_SECONDS },
    );

    logger.info(`Generated report for ${slug}`, {
      durationMs,
      sections: report.sections.length,
      inputTokens: report.meta.inputTokens,
      outputTokens: report.meta.outputTokens,
    });

    return {
      success: true,
      slug,
      hasOpenRequests: true,
      durationMs,
      report,
    };
  } catch (error) {
    const durationMs = Date.now() - startTime;

    if (error instanceof NoObjectGeneratedError) {
      logger.error("NoObjectGeneratedError", {
        slug,
        cause: error.cause,
        text: error.text?.slice(0, 1000),
        usage: error.usage,
        durationMs,
      });
      return {
        success: false,
        slug,
        hasOpenRequests: true,
        durationMs,
        error:
          "Failed to generate structured report. The model response could not be parsed.",
      };
    }

    logger.error(`Error generating insights for ${slug}`, {
      error: error instanceof Error ? error.message : String(error),
      durationMs,
    });
    return {
      success: false,
      slug,
      hasOpenRequests: false,
      durationMs,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}
