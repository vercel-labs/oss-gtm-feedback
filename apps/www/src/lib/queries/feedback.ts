"use server";

import { and, eq } from "drizzle-orm";
import type { SQL } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback, type severityEnum } from "@feedback/db/schema";
import type {
  FeedbackWithAccount,
  FeedbackWithRequestAndAccount,
} from "@feedback/db/types";

export async function getFeedback(
  requestId: string,
  includeAccount: boolean = false,
) {
  return db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.requestId, requestId),
    with: {
      user: true,
      ...(includeAccount && { account: true }),
    },
  });
}

export async function getFeedbackByCreator<T extends boolean>(
  creatorId: string,
  includeRequest: T,
): Promise<
  T extends true ? FeedbackWithRequestAndAccount[] : FeedbackWithAccount[]
> {
  return db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.creator, creatorId),
    with: { account: true, ...(includeRequest && { request: true }) },
    orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
  });
}

export async function getRecentFeedback(limit: number = 20) {
  return db.query.feedback.findMany({
    with: {
      user: true,
      account: true,
      request: true,
    },
    orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
    limit,
  });
}

export async function getFilteredFeedback({
  requestId,
  severity,
  searchTerm,
  sort,
}: {
  requestId: string;
  severity?: string | null;
  searchTerm?: string | null;
  sort?: "arr-asc" | "arr-desc" | "created-asc" | "created-desc" | null;
}) {
  // Build filters array
  const filters: SQL<unknown>[] = [eq(feedback.requestId, requestId)];

  if (severity) {
    filters.push(
      eq(
        feedback.severity,
        severity as (typeof severityEnum.enumValues)[number],
      ),
    );
  }

  // Fetch feedback with filters applied at DB level
  // Note: We only do severity filtering at DB level, search filtering is done client-side
  // to avoid issues with nullable fields and relation searches
  const fetchedFeedback = await db.query.feedback.findMany({
    where: and(...filters),
    with: {
      user: true,
      account: true,
    },
    // Apply orderBy if sort is specified
    ...(sort === "created-asc" ||
    sort === "created-desc" ||
    sort === "arr-asc" ||
    sort === "arr-desc"
      ? {
          orderBy: (feedback, { asc, desc }) => [
            sort === "created-asc"
              ? asc(feedback.createdAt)
              : sort === "created-desc"
                ? desc(feedback.createdAt)
                : sort === "arr-asc"
                  ? asc(feedback.accountId) // Note: Can't sort by account.arr directly in RQB
                  : desc(feedback.accountId),
          ],
        }
      : { orderBy: (feedback, { desc }) => [desc(feedback.createdAt)] }),
  });

  // Client-side filtering for search term (to search description and account name)
  let filteredFeedback = fetchedFeedback;
  if (searchTerm?.trim()) {
    const normalizedSearch = searchTerm.toLowerCase();
    filteredFeedback = fetchedFeedback.filter(
      (fb) =>
        fb.id.toLowerCase().includes(normalizedSearch) ||
        fb.description?.toLowerCase().includes(normalizedSearch) ||
        fb.account?.name?.toLowerCase().includes(normalizedSearch) ||
        fb.accountId?.toLowerCase().includes(normalizedSearch),
    );
  }

  // Post-process sorting for ARR (since we can't sort by relation field in RQB)
  if (sort === "arr-asc") {
    return [...filteredFeedback].sort(
      (a, b) => (a.account?.arr || 0) - (b.account?.arr || 0),
    );
  } else if (sort === "arr-desc") {
    return [...filteredFeedback].sort(
      (a, b) => (b.account?.arr || 0) - (a.account?.arr || 0),
    );
  }

  return filteredFeedback;
}
