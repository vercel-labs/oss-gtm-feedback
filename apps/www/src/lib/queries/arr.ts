"use server";

import { arrayContains, inArray } from "drizzle-orm";

import { db } from "@feedback/db";

export async function getAccountArr(accountId: string): Promise<number> {
  // "use cache";
  // cacheTag(`arr-account-${accountId}`);

  if (!accountId) return 0;

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.accountId, accountId),
  });

  const opportunityIds = entries
    .map((entry) => entry.opportunityId)
    .filter((id): id is string => id != null);

  if (opportunityIds.length === 0) return 0;

  const opportunities = await db.query.sfdcOpportunities.findMany({
    where: (opportunities) => inArray(opportunities.id, opportunityIds),
  });

  return opportunities.reduce((sum, opp) => sum + (opp.arr ?? 0), 0);
}

export async function getAreaArr(areaId: string): Promise<number> {
  // "use cache";
  // cacheTag(`arr-area-${areaId}`);

  if (!areaId) return 0;

  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback) => arrayContains(feedback.areaIds, [areaId]),
  });

  const feedbackIds = feedbackItems.map((f) => f.id);

  if (feedbackIds.length === 0) {
    console.debug(`No feedback items found for area ${areaId}`);
    return 0;
  }

  const entries = await db.query.entries.findMany({
    where: (entries) => inArray(entries.feedbackId, feedbackIds),
  });

  const opportunityIds = entries
    .map((entry) => entry.opportunityId)
    .filter((id): id is string => id != null);

  if (opportunityIds.length === 0) {
    console.debug(
      `No opportunity IDs found for area ${areaId} (${entries.length} entries, ${feedbackItems.length} feedback items)`,
    );
    return 0;
  }

  const opportunities = await db.query.sfdcOpportunities.findMany({
    where: (opportunities) => inArray(opportunities.id, opportunityIds),
  });

  return opportunities.reduce((sum, opp) => sum + (opp.arr ?? 0), 0);
}

export async function getFeedbackArr(feedbackId: string): Promise<number> {
  // "use cache";
  // cacheTag(`arr-feedback-${feedbackId}`);

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.feedbackId, feedbackId),
  });

  const opportunityIds = entries
    .map(({ opportunityId }) => opportunityId)
    .filter((opportunityId): opportunityId is string => opportunityId != null);

  if (opportunityIds.length === 0) return 0;

  const opportunities = await db.query.sfdcOpportunities.findMany({
    where: (opportunities) => inArray(opportunities.id, opportunityIds),
  });

  return opportunities.reduce((sum, opp) => {
    if (opp?.arr == null) return sum;
    return sum + opp.arr;
  }, 0);
}

export async function getEntryArr(entryId: string): Promise<number> {
  // "use cache";
  // cacheTag(`arr-entry-${entryId}`);

  const entry = await db.query.entries.findFirst({
    where: (entries, { eq }) => eq(entries.id, entryId),
  });

  if (entry?.opportunityId == null) {
    return 0;
  }

  const opportunity = await db.query.sfdcOpportunities.findFirst({
    where: (opportunities, { eq }) =>
      eq(opportunities.id, entry?.opportunityId ?? ""),
  });

  if (opportunity == null) {
    return 0;
  }

  return opportunity.arr ?? 0;
}
