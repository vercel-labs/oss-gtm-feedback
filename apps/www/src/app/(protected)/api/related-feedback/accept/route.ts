import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";
import { redis } from "@feedback/redis";
import { eq } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 },
      );
    }

    const body = await request.json();
    const { feedbackId, relatedFeedbackId } = body;

    if (!feedbackId || !relatedFeedbackId) {
      return NextResponse.json(
        {
          success: false,
          message: "feedbackId and relatedFeedbackId are required",
        },
        { status: 400 },
      );
    }

    // Update feedback record with related feedback ID
    await db
      .update(feedback)
      .set({ relatedFeedbackId: String(relatedFeedbackId) })
      .where(eq(feedback.id, String(feedbackId)));

    // Remove from Redis
    await redis.del(`related-feedback:${feedbackId}`);

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error accepting related feedback:", error);
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
      },
      { status: 500 },
    );
  }
}
