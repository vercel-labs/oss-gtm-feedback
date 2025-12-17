import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { redis } from "@feedback/redis";
import { db } from "@feedback/db";
import type { RelatedFeedbackMatch } from "@/workflows/find-all-related-feedback/steps/process-batch-related-feedback";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.isAdmin) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 403 },
      );
    }

    const keys = await redis.keys("related-feedback:*");
    if (keys.length === 0) {
      return NextResponse.json({
        success: true,
        results: [],
      });
    }

    const matches = await Promise.all(
      keys.map(async (key) => {
        const match = await redis.get<RelatedFeedbackMatch>(key);
        if (match) {
          const feedbackId = key.replace("related-feedback:", "");
          return { feedbackId, match };
        }
        return null;
      }),
    );

    const validMatches = matches.filter(
      (m): m is { feedbackId: string; match: RelatedFeedbackMatch } =>
        m !== null,
    );

    console.log(`Found ${validMatches.length} matches in Redis`);

    if (validMatches.length === 0) {
      return NextResponse.json({
        success: true,
        results: [],
      });
    }

    // Get full feedback details for each match
    const feedbackIds = validMatches.map((m) => m.feedbackId);
    console.log(`Fetching ${feedbackIds.length} feedback items from database`);

    const feedbacks = await db.query.feedback.findMany({
      where: (feedback, { inArray }) => inArray(feedback.id, feedbackIds),
      columns: {
        id: true,
        title: true,
        description: true,
        slug: true,
        areaIds: true,
        status: true,
      },
    });

    console.log(`Found ${feedbacks.length} feedback items in database`);

    // Get related feedback details if matches exist
    const relatedFeedbackIds = validMatches
      .map((m) => m.match.relatedFeedbackId)
      .filter(Boolean) as string[];
    const relatedFeedbacks =
      relatedFeedbackIds.length > 0
        ? await db.query.feedback.findMany({
            where: (feedback, { inArray }) =>
              inArray(feedback.id, relatedFeedbackIds),
            columns: {
              id: true,
              title: true,
              description: true,
              slug: true,
              areaIds: true,
              status: true,
            },
          })
        : [];

    const relatedFeedbackMap = new Map(
      relatedFeedbacks.map((fb) => [fb.id, fb]),
    );

    const results = validMatches.map((match) => {
      const feedback = feedbacks.find((f) => f.id === match.feedbackId);
      const relatedFeedback = match.match.relatedFeedbackId
        ? relatedFeedbackMap.get(match.match.relatedFeedbackId)
        : null;

      return {
        feedback: feedback || null,
        relatedFeedback: relatedFeedback || null,
        match: match.match,
      };
    });

    console.log(
      `Returning ${results.length} results, ${results.filter((r) => r.feedback).length} with feedback data`,
    );

    return NextResponse.json({
      success: true,
      results,
    });
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("Error getting related feedback results:", error);
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
      },
      { status: 500 },
    );
  }
}
