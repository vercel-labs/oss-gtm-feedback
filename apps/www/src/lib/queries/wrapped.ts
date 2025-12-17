"use server";

import { and, eq, gte, inArray, lte } from "drizzle-orm";

import { db } from "@feedback/db";

export interface WrappedStats {
  totalFeedbackCreated: number;
  totalEntriesCreated: number;
  highestArrOpportunity: {
    arr: number;
    accountId: string | null;
    accountName: string | null;
  };
  totalAccounts: {
    count: number;
    totalArr: number;
  };
  mostReferencedAccount: {
    accountId: string | null;
    accountName: string | null;
    count: number;
  };
  feedbackShipped: number;
}

export async function getUserWrappedStats(
  userId: string,
  year: number = new Date().getFullYear(),
): Promise<WrappedStats> {
  // calendar year range
  const startDate = `${year}-01-01T00:00:00.000Z`;
  const endDate = `${year}-12-31T23:59:59.999Z`;

  // 1. total feedback created by user in year
  const feedbackCreated = await db.query.feedback.findMany({
    where: (feedback) =>
      and(
        eq(feedback.creator, userId),
        gte(feedback.createdAt, startDate),
        lte(feedback.createdAt, endDate),
      ),
    columns: { id: true },
  });

  // 2. total entries created by user in year with account relations
  const userEntries = await db.query.entries.findMany({
    where: (entries) =>
      and(
        eq(entries.creator, userId),
        gte(entries.createdAt, startDate),
        lte(entries.createdAt, endDate),
      ),
    with: { account: true },
  });

  // 3. get highest arr opportunity from opportunities linked to user's entries
  const opportunityIds = userEntries
    .map((e) => e.opportunityId)
    .filter((id): id is string => id !== null);

  let highestArrOpp = {
    arr: 0,
    accountId: null as string | null,
    accountName: null as string | null,
  };

  if (opportunityIds.length > 0) {
    const opportunities = await db.query.sfdcOpportunities.findMany({
      where: (opps) => inArray(opps.id, opportunityIds),
      with: { account: true },
      orderBy: (opps, { desc }) => [desc(opps.arr)],
      limit: 1,
    });

    if (opportunities[0]) {
      highestArrOpp = {
        arr: Number(opportunities[0].arr ?? 0),
        accountId: opportunities[0].accountId,
        accountName: opportunities[0].account?.name ?? null,
      };
    }
  }

  // 4. total accounts count and sum of ALL opportunities for those accounts
  const uniqueAccountIds = Array.from(
    new Set(userEntries.map((e) => e.accountId)),
  );

  let totalOpportunityArr = 0;

  if (uniqueAccountIds.length > 0) {
    // fetch ALL opportunities for these accounts
    const allOpportunities = await db.query.sfdcOpportunities.findMany({
      where: (opps) => inArray(opps.accountId, uniqueAccountIds),
    });

    totalOpportunityArr = allOpportunities.reduce(
      (sum, opp) => sum + Number(opp.arr ?? 0),
      0,
    );
  }

  // 5. most referenced account by entry count
  const accountCounts = new Map<string, { name: string; count: number }>();

  for (const entry of userEntries) {
    if (entry.account) {
      const existing = accountCounts.get(entry.accountId);
      if (existing) {
        existing.count++;
      } else {
        accountCounts.set(entry.accountId, {
          name: entry.account.name,
          count: 1,
        });
      }
    }
  }

  const mostReferenced = Array.from(accountCounts.entries()).sort(
    (a, b) => b[1].count - a[1].count,
  )[0];

  // 6. feedback shipped count
  const feedbackShipped = await db.query.feedback.findMany({
    where: (feedback) =>
      and(
        eq(feedback.creator, userId),
        eq(feedback.status, "shipped"),
        gte(feedback.createdAt, startDate),
        lte(feedback.createdAt, endDate),
      ),
    columns: { id: true },
  });

  return {
    totalFeedbackCreated: feedbackCreated.length,
    totalEntriesCreated: userEntries.length,
    highestArrOpportunity: highestArrOpp,
    totalAccounts: {
      count: uniqueAccountIds.length,
      totalArr: totalOpportunityArr,
    },
    mostReferencedAccount: {
      accountId: mostReferenced?.[0] ?? null,
      accountName: mostReferenced?.[1].name ?? null,
      count: mostReferenced?.[1].count ?? 0,
    },
    feedbackShipped: feedbackShipped.length,
  };
}
