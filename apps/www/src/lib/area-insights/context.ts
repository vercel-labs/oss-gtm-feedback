import { and, arrayContains, eq, inArray } from "drizzle-orm";

import { db } from "@feedback/db";
import {
  areas,
  feedback,
  requests,
  sfdcAccounts,
  sfdcOpportunities,
} from "@feedback/db/schema";
import type { Severity } from "@feedback/db/types";

export interface OpenRequest {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface FeedbackData {
  id: string;
  requestId: string;
  accountId: string;
  severity: Severity;
  createdAt: string;
  opportunityId: string | null;
}

export interface AccountData {
  id: string;
  name: string;
  arr: number | null;
  isEnterprise: boolean | null;
  regionName: string | null;
  type: string | null;
  // segment fields (optional, from external data sources)
  industry: string | null;
  territory: string | null;
  segment: string | null;
  subSegment: string | null;
  region: string | null;
  salesType: string | null;
}

export interface StatusDistribution {
  open: number;
  shipped: number;
  deprioritized: number;
  shippedPercentage: number;
}

export interface OpportunityData {
  id: string;
  accountId: string;
  name: string;
  arr: number | null;
  stage: string | null;
  closeDate: Date | null;
}

export interface AreaInsightsContext {
  areaId: string;
  areaSlug: string;
  areaName: string;
  openRequests: OpenRequest[];
  allFeedback: FeedbackData[];
  accountsById: Map<string, AccountData>;
  opportunitiesById: Map<string, OpportunityData>;
  feedbackByRequestId: Map<string, FeedbackData[]>;
  requestById: Map<string, OpenRequest>;
  statusDistribution: StatusDistribution;
}

/**
 * Load a complete snapshot of data for an area's open requests.
 * This is passed to the agent as context so tools don't need to query the DB.
 */
export async function loadAreaInsightsContext(
  slug: string,
): Promise<AreaInsightsContext | null> {
  const area = await db.query.areas.findFirst({
    where: eq(areas.slug, slug),
  });

  if (!area) {
    return null;
  }

  const openRequests = await db.query.requests.findMany({
    where: and(
      arrayContains(requests.areaIds, [area.id]),
      eq(requests.status, "open"),
    ),
    columns: {
      id: true,
      slug: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  const allRequestsForArea = await db.query.requests.findMany({
    where: arrayContains(requests.areaIds, [area.id]),
    columns: { status: true },
  });

  const openCount = allRequestsForArea.filter(
    (r) => r.status === "open",
  ).length;
  const shippedCount = allRequestsForArea.filter(
    (r) => r.status === "shipped",
  ).length;
  const deprioritizedCount = allRequestsForArea.filter(
    (r) => r.status === "deprioritized",
  ).length;
  const relevantTotal = openCount + shippedCount;

  const statusDistribution: StatusDistribution = {
    open: openCount,
    shipped: shippedCount,
    deprioritized: deprioritizedCount,
    shippedPercentage:
      relevantTotal > 0 ? Math.round((shippedCount / relevantTotal) * 100) : 0,
  };

  if (openRequests.length === 0) {
    return {
      areaId: area.id,
      areaSlug: area.slug ?? slug,
      areaName: area.name,
      openRequests: [],
      allFeedback: [],
      accountsById: new Map(),
      opportunitiesById: new Map(),
      feedbackByRequestId: new Map(),
      requestById: new Map(),
      statusDistribution,
    };
  }

  const requestIds = openRequests.map((r) => r.id);

  const allFeedback = await db.query.feedback.findMany({
    where: inArray(feedback.requestId, requestIds),
    columns: {
      id: true,
      requestId: true,
      accountId: true,
      severity: true,
      createdAt: true,
      opportunityId: true,
    },
  });

  const accountIds = [...new Set(allFeedback.map((fb) => fb.accountId))];
  const opportunityIds = [
    ...new Set(allFeedback.map((fb) => fb.opportunityId).filter(Boolean)),
  ] as string[];

  const accountsData =
    accountIds.length > 0
      ? await db.query.sfdcAccounts.findMany({
          where: inArray(sfdcAccounts.id, accountIds),
          columns: {
            id: true,
            name: true,
            arr: true,
            isEnterprise: true,
            regionName: true,
            type: true,
          },
        })
      : [];

  // Segment details would come from an external source if configured
  const segmentDetails = new Map<
    string,
    {
      industry: string | null;
      territory: string | null;
      segment: string | null;
      subSegment: string | null;
      region: string | null;
      salesType: string | null;
    }
  >();

  const opportunitiesData =
    opportunityIds.length > 0
      ? await db.query.sfdcOpportunities.findMany({
          where: inArray(sfdcOpportunities.id, opportunityIds),
          columns: {
            id: true,
            accountId: true,
            name: true,
            arr: true,
            stage: true,
            closeDate: true,
          },
        })
      : [];

  const accountsById = new Map<string, AccountData>();
  for (const account of accountsData) {
    const details = segmentDetails.get(account.id);
    accountsById.set(account.id, {
      ...account,
      industry: details?.industry ?? null,
      territory: details?.territory ?? null,
      segment: details?.segment ?? null,
      subSegment: details?.subSegment ?? null,
      region: details?.region ?? null,
      salesType: details?.salesType ?? null,
    });
  }

  const opportunitiesById = new Map<string, OpportunityData>();
  for (const opp of opportunitiesData) {
    opportunitiesById.set(opp.id, opp);
  }

  const feedbackByRequestId = new Map<string, FeedbackData[]>();
  for (const fb of allFeedback) {
    const existing = feedbackByRequestId.get(fb.requestId) ?? [];
    existing.push(fb as FeedbackData);
    feedbackByRequestId.set(fb.requestId, existing);
  }

  const requestById = new Map<string, OpenRequest>();
  for (const request of openRequests) {
    requestById.set(request.id, request as OpenRequest);
  }

  return {
    areaId: area.id,
    areaSlug: area.slug ?? slug,
    areaName: area.name,
    openRequests: openRequests as OpenRequest[],
    allFeedback: allFeedback as FeedbackData[],
    accountsById,
    opportunitiesById,
    feedbackByRequestId,
    requestById,
    statusDistribution,
  };
}

/**
 * Helper to compute ARR for a set of account IDs
 */
export function computeArrForAccounts(
  accountIds: Set<string>,
  accountsById: Map<string, AccountData>,
): number {
  let total = 0;
  for (const id of accountIds) {
    const account = accountsById.get(id);
    if (account?.arr) {
      total += account.arr;
    }
  }
  return total;
}
