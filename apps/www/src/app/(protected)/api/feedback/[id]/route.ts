import { NextResponse } from "next/server";

import { auth } from "@/lib/auth";
import { db } from "@feedback/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json(
      { success: false, message: "Missing feedback ID" },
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

    const feedbackItem = await db.query.feedback.findFirst({
      where: (feedback, { eq }) => eq(feedback.id, id),
      with: {
        user: {
          columns: { id: true, email: true, name: true, avatar: true },
        },
        request: {
          columns: { id: true, title: true, slug: true },
        },
      },
    });

    if (!feedbackItem) {
      return NextResponse.json(
        { success: false, message: "Feedback not found" },
        { status: 404 },
      );
    }

    // Check if user can edit this feedback (creator or admin)
    if (feedbackItem.creator !== session.user.id && !session.user.isAdmin) {
      return NextResponse.json(
        {
          success: false,
          message: "You don't have permission to edit this feedback",
        },
        { status: 403 },
      );
    }

    // Fetch account data
    const account = await db.query.sfdcAccounts.findFirst({
      where: (accounts, { eq }) => eq(accounts.id, feedbackItem.accountId),
    });

    return NextResponse.json({
      success: true,
      feedback: feedbackItem,
      account,
    });
  } catch (error) {
    console.error("Error fetching feedback for editing:", error);
    return NextResponse.json(
      { success: false, message: "Failed to fetch feedback" },
      { status: 500 },
    );
  }
}
