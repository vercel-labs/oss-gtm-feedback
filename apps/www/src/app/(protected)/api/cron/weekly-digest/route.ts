import { NextResponse } from "next/server";
import { start } from "workflow/api";

import { weeklyDigestWorkflow } from "@/workflows/weekly-digest";
import { SERVER_ENV } from "@/lib/env.server";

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

  const workflow = await start(weeklyDigestWorkflow);

  return NextResponse.json(
    { message: "Weekly digest workflow started", workflow },
    { status: 200 },
  );
}
