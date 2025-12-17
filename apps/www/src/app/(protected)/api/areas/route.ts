import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET() {
  try {
    const areas = await db.query.areas.findMany({
      columns: {
        id: true,
        name: true,
        slug: true,
      },
      orderBy: (areas, { asc }) => [asc(areas.name)],
    });

    return NextResponse.json({
      success: true,
      areas,
    });
  } catch (error) {
    console.error("Error fetching product areas", error);
    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch product areas",
      },
      { status: 500 },
    );
  }
}
