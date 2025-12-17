import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET() {
  try {
    const feedback = await db.query.feedback.findMany({
      columns: {
        id: true,
        title: true,
        slug: true,
      },
      orderBy: (feedback, { desc }) => [desc(feedback.updatedAt)],
      limit: 50,
    });

    return NextResponse.json(feedback);
  } catch (error) {
    console.error("Failed to fetch feedback", error);
    return NextResponse.json(
      { error: "Failed to fetch feedback" },
      { status: 500 },
    );
  }
}
