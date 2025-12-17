import { NextResponse } from "next/server";

import { db } from "@feedback/db";
import {
  getAreaRawAnalyticsCached,
  type RawAreaAnalytics,
} from "@/lib/queries/analytics";

export type RawAreaAnalyticsResponse = RawAreaAnalytics & {
  areaId: string;
  slug: string;
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  try {
    const area = await db.query.areas.findFirst({
      where: (areas, { eq }) => eq(areas.slug, slug),
      columns: { id: true, slug: true },
    });

    if (!area) {
      return NextResponse.json(
        { error: "Area not found", slug },
        { status: 404 },
      );
    }

    console.log(`[Raw Analytics API] Fetching analytics for area: ${slug}`);

    const analytics = await getAreaRawAnalyticsCached(area.id);

    const response: RawAreaAnalyticsResponse = {
      ...analytics,
      areaId: area.id,
      slug: area.slug,
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error(`[Raw Analytics API] Error:`, error);

    return NextResponse.json(
      {
        error: "Failed to fetch raw analytics",
        message: error instanceof Error ? error.message : "Unknown error",
        slug,
      },
      { status: 500 },
    );
  }
}
