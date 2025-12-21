"use server";

import { arrayContains } from "drizzle-orm";
import { connection } from "next/server";

import { db } from "@feedback/db";
import type { User } from "@feedback/db/types";

export async function getRequestBySlugOrId({
  slug,
  id,
}: {
  slug?: string;
  id?: string;
}) {
  if (slug) {
    return db.query.requests.findFirst({
      where: (requests, { eq }) => eq(requests.slug, slug),
    });
  }

  if (id) {
    return db.query.requests.findFirst({
      where: (requests, { eq }) => eq(requests.id, id),
    });
  }

  return undefined;
}

export async function getRequestsByCreator(creatorId: string) {
  return db.query.requests.findMany({
    where: (requests, { eq }) => eq(requests.creator, creatorId),
  });
}

export async function getRequestsByArea(areaId: string) {
  return db.query.requests.findMany({
    where: (requests) => arrayContains(requests.areaIds, [areaId]),
  });
}

export async function getRequestWithFeedbackCount(slug: string) {
  const request = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.slug, slug),
  });

  if (!request) return null;

  const feedbackCount = await db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.requestId, request.id),
    columns: { id: true },
  });

  return {
    ...request,
    feedbackCount: feedbackCount.length,
  };
}

export interface TopSubmitter extends User {
  feedbackCount: number;
}

export async function getTopSubmitters({
  requestId,
  daysAgo,
  limit = 5,
}: {
  requestId?: string;
  daysAgo?: number;
  limit?: number;
} = {}): Promise<TopSubmitter[]> {
  "use server";

  await connection();

  // Get all feedback with user data, filtered by criteria
  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback, { and, gte, eq }) => {
      const conditions = [];

      if (daysAgo !== undefined) {
        const now = new Date();
        const fromDate = new Date(
          now.getTime() - daysAgo * 24 * 60 * 60 * 1000,
        );
        fromDate.setHours(0, 0, 0, 0);
        conditions.push(gte(feedback.createdAt, fromDate.toISOString()));
      }

      if (requestId) {
        conditions.push(eq(feedback.requestId, requestId));
      }

      return conditions.length > 0 ? and(...conditions) : undefined;
    },
    with: {
      user: true,
    },
  });

  // count feedback per user
  const userCounts = new Map<
    string,
    { user: (typeof feedbackItems)[0]["user"]; count: number }
  >();

  feedbackItems.forEach((fb) => {
    if (!fb.user) return;

    const userId = fb.user.id;
    const existing = userCounts.get(userId);

    if (existing) {
      existing.count++;
    } else {
      userCounts.set(userId, { user: fb.user, count: 1 });
    }
  });

  // convert to result format and sort
  return Array.from(userCounts.values())
    .map(({ user, count }) => ({
      ...user,
      feedbackCount: count,
    }))
    .sort((a, b) => b.feedbackCount - a.feedbackCount)
    .slice(0, limit);
}

export async function getRecentRequests(limit: number = 20) {
  return db.query.requests.findMany({
    orderBy: (requests, { desc }) => [desc(requests.createdAt)],
    limit,
  });
}
