import { NextResponse } from "next/server";
import { start } from "workflow/api";

import { SERVER_ENV } from "@/lib/env.server";
import { updateSfdcDataWorkflow } from "@/workflows/update-sfdc-data";

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");

  if (authHeader !== `Bearer ${SERVER_ENV.CRON_SECRET}`) {
    return NextResponse.json("Unauthorized", {
      status: 401,
    });
  }

  const workflow = await start(updateSfdcDataWorkflow);

  return NextResponse.json(
    { message: "Update SFDC data workflow started", workflow },
    { status: 200 },
  );
}
