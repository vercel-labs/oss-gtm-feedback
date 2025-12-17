"use server";

import { arrayContains, inArray } from "drizzle-orm";

import { db } from "@feedback/db";

export async function getAccountArr(accountId: string): Promise<number> {
  if (!accountId) return 0;

  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.accountId, accountId),
  });

  const opportunityIds = feedbackItems
    .map((fb) => fb.opportunityId)
    .filter((id): id is string => id != null);

  if (opportunityIds.length === 0) return 0;

  const opportunities = await db.query.sfdcOpportunities.findMany({
    where: (opportunities) => inArray(opportunities.id, opportunityIds),
  });

  return opportunities.reduce((sum, opp) => sum + (opp.arr ?? 0), 0);
}

export async function getAreaArr(areaId: string): Promise<number> {
  if (!areaId) return 0;

  const requests = await db.query.requests.findMany({
    where: (requests) => arrayContains(requests.areaIds, [areaId]),
  });

  const requestIds = requests.map((r) => r.id);

  if (requestIds.length === 0) {
    console.debug(`No requests found for area ${areaId}`);
    return 0;
  }

  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback) => inArray(feedback.requestId, requestIds),
  });

  const opportunityIds = feedbackItems
    .map((fb) => fb.opportunityId)
    .filter((id): id is string => id != null);

  if (opportunityIds.length === 0) {
    console.debug(
      `No opportunity IDs found for area ${areaId} (${feedbackItems.length} feedback, ${requests.length} requests)`,
    );
    return 0;
  }

  const opportunities = await db.query.sfdcOpportunities.findMany({
    where: (opportunities) => inArray(opportunities.id, opportunityIds),
  });

  return opportunities.reduce((sum, opp) => sum + (opp.arr ?? 0), 0);
}

export async function getRequestArr(requestId: string): Promise<number> {
  const feedbackItems = await db.query.feedback.findMany({
    where: (feedback, { eq }) => eq(feedback.requestId, requestId),
  });

  const opportunityIds = feedbackItems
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

export async function getFeedbackArr(feedbackId: string): Promise<number> {
  const fb = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, feedbackId),
  });

  if (fb?.opportunityId == null) {
    return 0;
  }

  const opportunity = await db.query.sfdcOpportunities.findFirst({
    where: (opportunities, { eq }) =>
      eq(opportunities.id, fb?.opportunityId ?? ""),
  });

  if (opportunity == null) {
    return 0;
  }

  return opportunity.arr ?? 0;
}
