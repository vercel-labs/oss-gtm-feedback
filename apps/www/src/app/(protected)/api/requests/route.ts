import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET() {
  try {
    const requestItems = await db.query.requests.findMany({
      columns: {
        id: true,
        title: true,
        slug: true,
      },
      orderBy: (requests, { desc }) => [desc(requests.updatedAt)],
      limit: 50,
    });

    return NextResponse.json(requestItems);
  } catch (error) {
    console.error("Failed to fetch requests", error);
    return NextResponse.json(
      { error: "Failed to fetch requests" },
      { status: 500 },
    );
  }
}
