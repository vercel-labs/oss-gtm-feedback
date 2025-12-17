"use server";

import { and, eq, type SQL } from "drizzle-orm";

import { db } from "@feedback/db";
import { entries, type severityEnum } from "@feedback/db/schema";
import type {
  EntryWithAccount,
  EntryWithFeedbackAndAccount,
} from "@feedback/db/types";

export async function getEntries(
  feedbackItemId: string,
  includeAccount: boolean = false,
) {
  // "use cache";
  // cacheTag(`entries-${feedbackItemId}${includeAccount ? "-with-account" : ""}`);

  return db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.feedbackId, feedbackItemId),
    with: {
      user: true,
      ...(includeAccount && { account: true }),
    },
  });
}

export async function getEntriesByCreator<T extends boolean>(
  creatorId: string,
  includeFeedback: T,
): Promise<
  T extends true ? EntryWithFeedbackAndAccount[] : EntryWithAccount[]
> {
  // "use cache";
  // cacheTag(`entries-${creatorId}`);

  return db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.creator, creatorId),
    with: { account: true, ...(includeFeedback && { feedback: true }) },
    orderBy: (entries, { desc }) => [desc(entries.createdAt)],
  });
}

export async function getRecentEntries(limit: number = 20) {
  // "use cache";
  // cacheTag("recent-entries");

  return db.query.entries.findMany({
    with: {
      user: true,
      account: true,
      feedback: true,
    },
    orderBy: (entries, { desc }) => [desc(entries.createdAt)],
    limit,
  });
}

export async function getFilteredEntries({
  feedbackId,
  severity,
  searchTerm,
  sort,
}: {
  feedbackId: string;
  severity?: string | null;
  searchTerm?: string | null;
  sort?: "arr-asc" | "arr-desc" | "created-asc" | "created-desc" | null;
}) {
  // "use cache";
  // Cache based on all filter parameters
  // cacheTag(
  //   `entries-filtered-${feedbackId}-${severity || "none"}-${searchTerm || "none"}-${sort || "none"}`,
  // );

  // Build filters array
  const filters: SQL<unknown>[] = [eq(entries.feedbackId, feedbackId)];

  if (severity) {
    filters.push(
      eq(
        entries.severity,
        severity as (typeof severityEnum.enumValues)[number],
      ),
    );
  }

  // Fetch entries with filters applied at DB level
  // Note: We only do severity filtering at DB level, search filtering is done client-side
  // to avoid issues with nullable fields and relation searches
  const fetchedEntries = await db.query.entries.findMany({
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
          orderBy: (entries, { asc, desc }) => [
            sort === "created-asc"
              ? asc(entries.createdAt)
              : sort === "created-desc"
                ? desc(entries.createdAt)
                : sort === "arr-asc"
                  ? asc(entries.accountId) // Note: Can't sort by account.arr directly in RQB
                  : desc(entries.accountId),
          ],
        }
      : { orderBy: (entries, { desc }) => [desc(entries.createdAt)] }),
  });

  // Client-side filtering for search term (to search description and account name)
  let filteredEntries = fetchedEntries;
  if (searchTerm?.trim()) {
    const normalizedSearch = searchTerm.toLowerCase();
    filteredEntries = fetchedEntries.filter(
      (entry) =>
        entry.id.toLowerCase().includes(normalizedSearch) ||
        entry.description?.toLowerCase().includes(normalizedSearch) ||
        entry.account?.name?.toLowerCase().includes(normalizedSearch) ||
        entry.accountId?.toLowerCase().includes(normalizedSearch),
    );
  }

  // Post-process sorting for ARR (since we can't sort by relation field in RQB)
  if (sort === "arr-asc") {
    return [...filteredEntries].sort(
      (a, b) => (a.account?.arr || 0) - (b.account?.arr || 0),
    );
  } else if (sort === "arr-desc") {
    return [...filteredEntries].sort(
      (a, b) => (b.account?.arr || 0) - (a.account?.arr || 0),
    );
  }

  return filteredEntries;
}
