import { NextResponse } from "next/server";

import { generateAndCacheAreaInsights } from "@/lib/area-insights/generate";
import { auth } from "@/lib/auth";
import { SERVER_ENV } from "@/lib/env.server";
import { redis } from "@feedback/redis";

export type CachedAreaInsightsReport = {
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
  };
};

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const url = new URL(request.url);
  const refresh = url.searchParams.get("refresh") === "true";

  const session = await auth();
  const userId = session?.user?.id ?? SERVER_ENV.SYSTEM_USER_ID;

  console.log(
    `[Area Insights] Starting generation for area: ${slug}${refresh ? " (refresh requested)" : ""} by user: ${userId}`,
  );

  try {
    if (!refresh) {
      const dateStr = new Date().toISOString().split("T")[0];
      const cacheKey = `area-insights:${slug}:${dateStr}`;
      const cached = await redis.get<CachedAreaInsightsReport>(cacheKey);

      if (cached) {
        // Default userId to SYSTEM_USER_ID for older cached objects
        if (cached.meta && !cached.meta.userId) {
          cached.meta.userId = SERVER_ENV.SYSTEM_USER_ID;
        } else if (!cached.meta) {
          cached.meta = { durationMs: 0, userId: SERVER_ENV.SYSTEM_USER_ID };
        }

        console.log(`[Area Insights] Cache hit for ${slug}`);
        return NextResponse.json({
          ...cached,
          meta: {
            ...cached.meta,
            cached: true,
            cacheKey,
          },
        });
      }
    }

    const result = await generateAndCacheAreaInsights({ slug, userId });

    if (!result.success) {
      if (result.error === "Area not found") {
        return NextResponse.json(
          { error: "Area not found", slug },
          { status: 404 },
        );
      }
      return NextResponse.json(
        {
          error: "Failed to generate insights",
          message: result.error,
          slug,
          durationMs: result.durationMs,
        },
        { status: 500 },
      );
    }

    console.log(
      `[Area Insights] Generation complete in ${result.durationMs}ms`,
    );

    return NextResponse.json(result.report);
  } catch (error) {
    console.error(`[Area Insights] Error:`, error);

    return NextResponse.json(
      {
        error: "Failed to generate insights",
        message: error instanceof Error ? error.message : "Unknown error",
        slug,
      },
      { status: 500 },
    );
  }
}
