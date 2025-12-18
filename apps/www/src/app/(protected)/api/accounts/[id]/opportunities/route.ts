import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Missing accountId" },
      { status: 400 },
    );
  }

  try {
    const opportunities = await db.query.sfdcOpportunities.findMany({
      where: (sfdcOpportunities, { eq }) => eq(sfdcOpportunities.accountId, id),
      orderBy: (sfdcOpportunities, { desc }) => [
        desc(sfdcOpportunities.closeDate),
        desc(sfdcOpportunities.arr),
      ],
    });

    return NextResponse.json({ success: true, opportunities });
  } catch (error) {
    console.error("Error fetching opportunities:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch opportunities" },
      { status: 500 },
    );
  }
}
