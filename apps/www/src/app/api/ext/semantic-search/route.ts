import { NextResponse } from "next/server";
import { start } from "workflow/api";
import { z } from "zod";

import { externalApiHandler } from "@/lib/api/handlers";
import { semanticSearchWorkflow } from "@/workflows/semantic-search";

const semanticSearchSchema = z.object({
  query: z.string().min(1, "Query is required"),
});

export const POST = externalApiHandler(async (request: Request) => {
  try {
    const body = await request.json();

    // Validate data with Zod
    const validationResult = semanticSearchSchema.safeParse(body);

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

    const { query } = validationResult.data;

    // Start workflow and wait for completion
    const run = await start(semanticSearchWorkflow, [{ query }]);
    const result = await run.returnValue;

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error processing semantic search request:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
});
