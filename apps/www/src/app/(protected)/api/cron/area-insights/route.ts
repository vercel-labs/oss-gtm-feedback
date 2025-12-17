import { NextResponse } from "next/server";
import { start } from "workflow/api";

import { SERVER_ENV } from "@/lib/env.server";
import { generateAllAreaInsightsWorkflow } from "@/workflows/area-insights";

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

  console.log("[Area Insights Cron] Starting area insights regeneration...");

  const workflow = await start(generateAllAreaInsightsWorkflow);

  return NextResponse.json(
    { message: "Area insights regeneration workflow started", workflow },
    { status: 200 },
  );
}
