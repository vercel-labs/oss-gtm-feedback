import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { db } from "@feedback/db";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Missing entry ID" },
      { status: 400 },
    );
  }

  try {
    const session = await auth();
    if (!session?.user) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 },
      );
    }

    const entry = await db.query.entries.findFirst({
      where: (entries, { eq }) => eq(entries.id, id),
      with: {
        user: {
          columns: { id: true, email: true, name: true, avatar: true },
        },
        feedback: {
          columns: { id: true, title: true, slug: true },
        },
      },
    });

    if (!entry) {
      return NextResponse.json(
        { success: false, message: "Entry not found" },
        { status: 404 },
      );
    }

    // Check if user can edit this entry (creator or admin)
    if (entry.creator !== session.user.id && !session.user.isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "You don't have permission to edit this entry",
        },
        { status: 403 },
      );
    }

    // Fetch account data
    const account = await db.query.sfdcAccounts.findFirst({
      where: (accounts, { eq }) => eq(accounts.id, entry.accountId),
    });

    return NextResponse.json({ success: true, entry, account });
  } catch (error) {
    console.error("Error fetching entry for editing:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch entry" },
      { status: 500 },
    );
  }
}
