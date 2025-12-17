"use server";

import { arrayContains } from "drizzle-orm";
import { connection } from "next/server";

import { db } from "@feedback/db";
import type { User } from "@feedback/db/types";

export async function getFeedbackItemBySlugOrId({
  slug,
  id,
}: {
  slug?: string;
  id?: string;
}) {
  // "use cache";

  // const cacheKey = slug ? `feedback-slug-${slug}` : `feedback-id-${id}`;
  // cacheTag(cacheKey);

  if (slug) {
    return db.query.feedback.findFirst({
      where: (feedback, { eq }) => eq(feedback.slug, slug),
    });
  }

  if (id) {
    return db.query.feedback.findFirst({
      where: (feedback, { eq }) => eq(feedback.id, id),
    });
  }

  return undefined;
}

export async function getFeedbackByCreator(creatorId: string) {
  // "use cache";
  // cacheTag(`feedback-${creatorId}`);

  return db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.creator, creatorId),
  });
}

export async function getFeedbackByArea(areaId: string) {
  // "use cache";
  // cacheTag(`feedback-area-${areaId}`);

  return db.query.feedback.findMany({
    where: (feedback) => arrayContains(feedback.areaIds, [areaId]),
  });
}

export async function getFeedbackWithEntriesCount(slug: string) {
  // "use cache";
  // cacheTag(`feedback-metadata-${slug}`);

  const feedbackItem = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.slug, slug),
  });

  if (!feedbackItem) return null;

  const entriesCount = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.feedbackId, feedbackItem.id),
    columns: { id: true },
  });

  return {
    ...feedbackItem,
    entriesCount: entriesCount.length,
  };
}

export interface TopSubmitter extends User {
  entries: number;
}

export async function getTopSubmitters({
  feedbackItemId,
  daysAgo,
  limit = 5,
}: {
  feedbackItemId?: string;
  daysAgo?: number;
  limit?: number;
} = {}): Promise<TopSubmitter[]> {
  "use server";

  await connection();

  // "use cache";

  // const tags = ["top-submitters"];
  // if (feedbackItemId) tags.push(`top-submitters-feedback-${feedbackItemId}`);
  // if (daysAgo) tags.push(`top-submitters-days-${daysAgo}`);

  // cacheTag(...tags);

  // Get all entries with user data, filtered by criteria
  const entries = await db.query.entries.findMany({
    where: (entries, { and, gte, eq }) => {
      const conditions = [];

      if (daysAgo !== undefined) {
        const now = new Date();
        const fromDate = new Date(
          now.getTime() - daysAgo * 24 * 60 * 60 * 1000,
        );
        fromDate.setHours(0, 0, 0, 0);
        conditions.push(gte(entries.createdAt, fromDate.toISOString()));
      }

      if (feedbackItemId) {
        conditions.push(eq(entries.feedbackId, feedbackItemId));
      }

      return conditions.length > 0 ? and(...conditions) : undefined;
    },
    with: {
      user: true,
    },
  });

  // count entries per user
  const userCounts = new Map<
    string,
    { user: (typeof entries)[0]["user"]; count: number }
  >();

  entries.forEach((entry) => {
    if (!entry.user) return;

    const userId = entry.user.id;
    const existing = userCounts.get(userId);

    if (existing) {
      existing.count++;
    } else {
      userCounts.set(userId, { user: entry.user, count: 1 });
    }
  });

  // convert to result format and sort
  return Array.from(userCounts.values())
    .map(({ user, count }) => ({
      ...user,
      entries: count,
    }))
    .sort((a, b) => b.entries - a.entries)
    .slice(0, limit);
}

export async function getRecentFeedback(limit: number = 20) {
  // "use cache";
  // cacheTag("recent-feedback");

  return db.query.feedback.findMany({
    orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
    limit,
  });
}
