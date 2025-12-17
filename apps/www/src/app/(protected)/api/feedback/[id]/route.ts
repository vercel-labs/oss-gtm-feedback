import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Missing feedback ID" },
      { status: 400 },
    );
  }

  try {
    const feedback = await db.query.feedback.findFirst({
      where: (feedback, { eq }) => eq(feedback.id, id),
    });

    if (!feedback) {
      return NextResponse.json(
        { success: false, message: "Feedback not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      feedback,
    });
  } catch (error) {
    console.error("Error fetching feedback:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch feedback" },
      { status: 500 },
    );
  }
}
