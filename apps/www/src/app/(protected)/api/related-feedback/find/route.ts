import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { auth } from "@/lib/auth";
import { findAllRelatedFeedbackWorkflow } from "@/workflows/find-all-related-feedback";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 },
      );
    }

    const workflow = await start(findAllRelatedFeedbackWorkflow);

    return NextResponse.json({
      success: true,
      workflow: {
        runId: workflow.runId,
      },
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error starting find all related feedback workflow:", error);
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
      },
      { status: 500 },
    );
  }
}
