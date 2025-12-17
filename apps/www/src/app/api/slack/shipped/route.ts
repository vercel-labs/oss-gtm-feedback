import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";
import { markFeedbackShippedWorkflow } from "@/workflows/feedback/mark-shipped";

const shippedSchema = z.object({
  slug: z.string().min(1, "Feedback slug is required"),
});

export const POST = slackHandler(async (request) => {
  try {
    const body = await request.json();

    // Validate input
    const validationResult = shippedSchema.safeParse(body);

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

    const { slug } = validationResult.data;

    // Start the workflow and await the result
    const run = await start(markFeedbackShippedWorkflow, [{ slug }]);
    const result = await run.returnValue;

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error processing shipped request:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
});
