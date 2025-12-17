import { NextResponse } from "next/server";
import { start } from "workflow/api";

import { SERVER_ENV } from "@/lib/env.server";
import { syncEmbeddingsWorkflow } from "@/workflows/sync-embeddings";

export async function GET(request: Request) {
  if (!SERVER_ENV.CRON_SECRET) {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 503 },
    );
  }

  const authHeader = request.headers.get("authorization");

  if (authHeader !== `Bearer ${SERVER_ENV.CRON_SECRET}`) {
    return NextResponse.json("Unauthorized", {
      status: 401,
    });
  }

  const workflow = await start(syncEmbeddingsWorkflow);

  return NextResponse.json(
    { message: "Sync embeddings workflow started", workflow },
    { status: 200 },
  );
}
