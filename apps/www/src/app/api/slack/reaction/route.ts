import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";
import { ingestSlackFeedbackFromReactionWorkflow } from "@/workflows/ingest-slack-feedback-from-reaction";

const reactionSchema = z.object({
  channel: z.string().min(1, "Channel is required"),
  message_ts: z.string().min(1, "Message timestamp is required"),
  thread_ts: z.string().nullable().optional(),
  user_id: z.string().min(1, "User ID is required"),
  user_name: z.string().min(1).default("Unknown"),
});

export const POST = slackHandler(async (request) => {
  try {
    const body = await request.json();

    // Validate data with Zod
    const validationResult = reactionSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          message: "Invalid request data",
          details: validationResult.error.issues,
        },
        { status: 400 },
      );
    }

    const data = validationResult.data;

    // Start workflow asynchronously
    await start(ingestSlackFeedbackFromReactionWorkflow, [
      {
        channel: data.channel,
        message_ts: data.message_ts,
        thread_ts: data.thread_ts || null,
        user_id: data.user_id,
        user_name: data.user_name,
      },
    ]);

    return NextResponse.json({
      success: true,
      message: "Reaction workflow started",
    });
  } catch (error) {
    console.error("Error processing reaction request:", error);
    return NextResponse.json(
      {
        error: "Invalid request body",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
});
