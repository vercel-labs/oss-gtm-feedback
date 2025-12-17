import { NextResponse } from "next/server";
import { resumeHook } from "workflow/api";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";

const resumeHookSchema = z.object({
  token: z.string().min(1, "Token is required"),
  approved: z.boolean(),
  messageTs: z.string().optional(),
  channelId: z.string().optional(),
  originalText: z.string().optional(),
});

export const POST = slackHandler(async (request) => {
  try {
    const body = await request.json();

    // Validate data with Zod
    const validationResult = resumeHookSchema.safeParse(body);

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

    const { token, approved, messageTs, channelId, originalText } =
      validationResult.data;

    // Build the hook payload with only defined values
    const hookPayload: {
      approved: boolean;
      messageTs?: string;
      channelId?: string;
      originalText?: string;
    } = { approved };

    if (messageTs) {
      hookPayload.messageTs = messageTs;
    }
    if (channelId) {
      hookPayload.channelId = channelId;
    }
    if (originalText) {
      hookPayload.originalText = originalText;
    }

    // Resume the workflow hook
    await resumeHook(token, hookPayload);

    return NextResponse.json({
      success: true,
      message: "Hook resumed successfully",
    });
  } catch (error) {
    console.error("Error resuming hook:", error);
    return NextResponse.json(
      {
        error: "Failed to resume hook",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
});
