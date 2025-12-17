import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { redis } from "@feedback/redis";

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
    const { feedbackId } = body;

    if (!feedbackId) {
      return NextResponse.json(
        {
          success: false,
          message: "feedbackId is required",
        },
        { status: 400 },
      );
    }

    // Remove from Redis
    await redis.del(`related-feedback:${feedbackId}`);

    return NextResponse.json({
      success: true,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error denying related feedback:", error);
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
      },
      { status: 500 },
    );
  }
}
