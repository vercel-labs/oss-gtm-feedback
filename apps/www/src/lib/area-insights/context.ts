import { and, arrayContains, eq, inArray } from "drizzle-orm";

import { db } from "@feedback/db";
import {
  areas,
  entries,
  feedback,
  sfdcAccounts,
  sfdcOpportunities,
} from "@feedback/db/schema";
import type { Severity } from "@feedback/db/types";
import { getAccountSegmentDetails } from "../salesforce/accounts";

export interface OpenRequest {
  id: string;
  slug: string | null;
  title: string;
  description: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

export interface EntryData {
  id: string;
  feedbackId: string;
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
  // Salesforce segment fields (from Snowflake via Verceforce)
  industry: string | null;
  territory: string | null;
  segment: string | null;
  subSegment: string | null;
  region: string | null; // Snowflake-derived region (override > base)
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
  allEntries: EntryData[];
  accountsById: Map<string, AccountData>;
  opportunitiesById: Map<string, OpportunityData>;
  entriesByRequestId: Map<string, EntryData[]>;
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

  const openRequests = await db.query.feedback.findMany({
    where: and(
      arrayContains(feedback.areaIds, [area.id]),
      eq(feedback.status, "open"),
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

  const allFeedbackForArea = await db.query.feedback.findMany({
    where: arrayContains(feedback.areaIds, [area.id]),
    columns: { status: true },
  });

  const openCount = allFeedbackForArea.filter(
    (f) => f.status === "open",
  ).length;
  const shippedCount = allFeedbackForArea.filter(
    (f) => f.status === "shipped",
  ).length;
  const deprioritizedCount = allFeedbackForArea.filter(
    (f) => f.status === "deprioritized",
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
      allEntries: [],
      accountsById: new Map(),
      opportunitiesById: new Map(),
      entriesByRequestId: new Map(),
      requestById: new Map(),
      statusDistribution,
    };
  }

  const requestIds = openRequests.map((r) => r.id);

  const allEntries = await db.query.entries.findMany({
    where: inArray(entries.feedbackId, requestIds),
    columns: {
      id: true,
      feedbackId: true,
      accountId: true,
      severity: true,
      createdAt: true,
      opportunityId: true,
    },
  });

  const accountIds = [...new Set(allEntries.map((e) => e.accountId))];
  const opportunityIds = [
    ...new Set(allEntries.map((e) => e.opportunityId).filter(Boolean)),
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

  let salesforceDetails = new Map<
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
  try {
    salesforceDetails = await getAccountSegmentDetails(accountIds);
  } catch (error) {
    console.warn(
      "[Area Insights] Failed to fetch Snowflake segment details:",
      error,
    );
  }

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
    const sfDetails = salesforceDetails.get(account.id);
    accountsById.set(account.id, {
      ...account,
      industry: sfDetails?.industry ?? null,
      territory: sfDetails?.territory ?? null,
      segment: sfDetails?.segment ?? null,
      subSegment: sfDetails?.subSegment ?? null,
      region: sfDetails?.region ?? null,
      salesType: sfDetails?.salesType ?? null,
    });
  }

  const opportunitiesById = new Map<string, OpportunityData>();
  for (const opp of opportunitiesData) {
    opportunitiesById.set(opp.id, opp);
  }

  const entriesByRequestId = new Map<string, EntryData[]>();
  for (const entry of allEntries) {
    const existing = entriesByRequestId.get(entry.feedbackId) ?? [];
    existing.push(entry as EntryData);
    entriesByRequestId.set(entry.feedbackId, existing);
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
    allEntries: allEntries as EntryData[],
    accountsById,
    opportunitiesById,
    entriesByRequestId,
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
