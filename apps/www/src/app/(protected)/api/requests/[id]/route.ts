import { NextResponse } from "next/server";

import { db } from "@feedback/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Missing request ID" },
      { status: 400 },
    );
  }

  try {
    const request = await db.query.requests.findFirst({
      where: (requests, { eq }) => eq(requests.id, id),
    });

    if (!request) {
      return NextResponse.json(
        { success: false, message: "Request not found" },
        { status: 404 },
      );
    }

    return NextResponse.json({
      success: true,
      request,
    });
  } catch (error) {
    console.error("Error fetching request:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch request" },
      { status: 500 },
    );
  }
}
