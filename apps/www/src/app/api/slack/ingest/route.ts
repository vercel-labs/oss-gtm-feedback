import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { z } from "zod";

import { slackHandler } from "@/lib/api/handlers";
import { ingestSlackFeedbackWorkflow } from "@/workflows/ingest-slack-feedback";

const slackFeedbackSchema = z.object({
  severity: z.enum(["low", "medium", "high"]),
  accountId: z.string().min(1, "Account ID is required"),
  opportunityId: z.string().optional().default(""),
  customerPain: z.string().min(1, "Customer pain description is required"),
  links: z.array(z.string()).default([]),
  submittedBy: z.string().min(1, "Submitted by is required"),
  submitterName: z.string().min(1).default("Unknown"),
  submittedAt: z.string().transform((val) => new Date(val)),
});

export const POST = slackHandler(async (request) => {
  try {
    const body = await request.json();

    // Validate data with Zod
    const validationResult = slackFeedbackSchema.safeParse(body);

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
    await start(ingestSlackFeedbackWorkflow, [
      {
        severity: data.severity,
        accountId: data.accountId,
        opportunityId: data.opportunityId,
        customerPain: data.customerPain,
        links: data.links,
        submittedBy: data.submittedBy,
        submitterName: data.submitterName,
        submittedAt:
          data.submittedAt?.toISOString() || new Date().toISOString(),
      },
    ]);

    return NextResponse.json({
      success: true,
      message: "Feedback processing started",
    });
  } catch (error) {
    console.error("Error processing ingest request:", error);
    return NextResponse.json(
      {
        error: "Invalid request body",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 400 },
    );
  }
});
