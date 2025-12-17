"use server";

import { startOfDay, subDays } from "date-fns";
import { and, arrayContains, gte, inArray, sql } from "drizzle-orm";

import { db } from "@feedback/db";
import { entries, feedback, sfdcAccounts, users } from "@feedback/db/schema";
import { redis } from "@feedback/redis";

import { getFeedbackIdsForArea } from "./helpers";

export interface MonthlyRequestData {
  monthStart: string;
  label: string;
  requestCount: number;
  entryCount: number;
}

export interface CreatorData {
  userId: string;
  name: string;
  image: string | null;
  requestCount: number;
}

export interface SeverityData {
  high: number;
  medium: number;
  low: number;
  highArr: number;
  mediumArr: number;
  lowArr: number;
}

export interface EntriesData {
  totalEntries: number;
  last30Days: number;
}

export interface RawAreaAnalytics {
  months: MonthlyRequestData[];
  creators: CreatorData[];
  severity: SeverityData;
  entries: EntriesData;
  generatedAt: string;
}

const CACHE_TTL_SECONDS = 3600;

function formatMonthLabel(date: Date): string {
  return date.toLocaleDateString("en-US", { month: "short" });
}

async function computeMonthlyData(
  areaId: string,
): Promise<MonthlyRequestData[]> {
  const now = new Date();
  const months: MonthlyRequestData[] = [];
  const feedbackIds = await getFeedbackIdsForArea(areaId);

  for (let i = 11; i >= 0; i--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthEnd = new Date(
      now.getFullYear(),
      now.getMonth() - i + 1,
      0,
      23,
      59,
      59,
      999,
    );

    const monthFeedback = await db.query.feedback.findMany({
      where: and(
        arrayContains(feedback.areaIds, [areaId]),
        gte(feedback.createdAt, monthStart.toISOString()),
        sql`${feedback.createdAt} <= ${monthEnd.toISOString()}`,
      ),
      columns: { id: true },
    });

    let monthEntries: { id: string }[] = [];
    if (feedbackIds.length > 0) {
      monthEntries = await db.query.entries.findMany({
        where: and(
          inArray(entries.feedbackId, feedbackIds),
          gte(entries.createdAt, monthStart.toISOString()),
          sql`${entries.createdAt} <= ${monthEnd.toISOString()}`,
        ),
        columns: { id: true },
      });
    }

    months.push({
      monthStart: monthStart.toISOString(),
      label: formatMonthLabel(monthStart),
      requestCount: monthFeedback.length,
      entryCount: monthEntries.length,
    });
  }

  return months;
}

async function computeCreatorData(areaId: string): Promise<CreatorData[]> {
  const yearAgo = startOfDay(subDays(new Date(), 365));

  const feedbackItems = await db.query.feedback.findMany({
    where: and(
      arrayContains(feedback.areaIds, [areaId]),
      gte(feedback.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true, creator: true },
  });

  const creatorCounts = new Map<string, number>();
  for (const item of feedbackItems) {
    if (item.creator) {
      creatorCounts.set(
        item.creator,
        (creatorCounts.get(item.creator) ?? 0) + 1,
      );
    }
  }

  const topCreatorIds = [...creatorCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([id]) => id);

  if (topCreatorIds.length === 0) {
    return [];
  }

  const userDetails = await db.query.users.findMany({
    where: inArray(users.id, topCreatorIds),
    columns: { id: true, name: true, image: true },
  });

  const userMap = new Map(userDetails.map((u) => [u.id, u]));

  return topCreatorIds.map((id) => {
    const user = userMap.get(id);
    return {
      userId: id,
      name: user?.name ?? "Unknown",
      image: user?.image ?? null,
      requestCount: creatorCounts.get(id) ?? 0,
    };
  });
}

async function computeSeverityData(areaId: string): Promise<SeverityData> {
  const yearAgo = startOfDay(subDays(new Date(), 365));
  const feedbackIds = await getFeedbackIdsForArea(areaId);

  if (feedbackIds.length === 0) {
    return { high: 0, medium: 0, low: 0, highArr: 0, mediumArr: 0, lowArr: 0 };
  }

  const areaEntries = await db.query.entries.findMany({
    where: and(
      inArray(entries.feedbackId, feedbackIds),
      gte(entries.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true, severity: true, accountId: true },
  });

  const severityCounts = { high: 0, medium: 0, low: 0 };
  const accountsBySeverity: Record<string, Set<string>> = {
    high: new Set(),
    medium: new Set(),
    low: new Set(),
  };

  for (const entry of areaEntries) {
    severityCounts[entry.severity]++;
    accountsBySeverity[entry.severity].add(entry.accountId);
  }

  const getArrForAccounts = async (accountIds: string[]): Promise<number> => {
    if (accountIds.length === 0) return 0;
    const accounts = await db.query.sfdcAccounts.findMany({
      where: inArray(sfdcAccounts.id, accountIds),
      columns: { arr: true },
    });
    return accounts.reduce((sum, acc) => sum + (acc.arr ?? 0), 0);
  };

  const [highArr, mediumArr, lowArr] = await Promise.all([
    getArrForAccounts([...accountsBySeverity.high]),
    getArrForAccounts([...accountsBySeverity.medium]),
    getArrForAccounts([...accountsBySeverity.low]),
  ]);

  return {
    ...severityCounts,
    highArr,
    mediumArr,
    lowArr,
  };
}

async function computeEntriesData(areaId: string): Promise<EntriesData> {
  const feedbackIds = await getFeedbackIdsForArea(areaId);

  if (feedbackIds.length === 0) {
    return { totalEntries: 0, last30Days: 0 };
  }

  const yearAgo = startOfDay(subDays(new Date(), 365));
  const thirtyDaysAgo = startOfDay(subDays(new Date(), 30));

  const totalEntriesResult = await db.query.entries.findMany({
    where: and(
      inArray(entries.feedbackId, feedbackIds),
      gte(entries.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true },
  });

  const last30DaysResult = await db.query.entries.findMany({
    where: and(
      inArray(entries.feedbackId, feedbackIds),
      gte(entries.createdAt, thirtyDaysAgo.toISOString()),
    ),
    columns: { id: true },
  });

  return {
    totalEntries: totalEntriesResult.length,
    last30Days: last30DaysResult.length,
  };
}

export async function computeAreaRawAnalytics(
  areaId: string,
): Promise<RawAreaAnalytics> {
  const [months, creators, severity, entriesData] = await Promise.all([
    computeMonthlyData(areaId),
    computeCreatorData(areaId),
    computeSeverityData(areaId),
    computeEntriesData(areaId),
  ]);

  return {
    months,
    creators,
    severity,
    entries: entriesData,
    generatedAt: new Date().toISOString(),
  };
}

export async function getAreaRawAnalyticsCached(
  areaId: string,
): Promise<RawAreaAnalytics> {
  const cacheKey = `area:${areaId}:analytics:raw:v1`;

  const cached = await redis.get<RawAreaAnalytics>(cacheKey);
  if (cached) {
    console.log(`[Raw Analytics] Cache hit for area ${areaId}`);
    return cached;
  }

  console.log(`[Raw Analytics] Cache miss for area ${areaId}, computing...`);
  const analytics = await computeAreaRawAnalytics(areaId);

  await redis.set(cacheKey, analytics, { ex: CACHE_TTL_SECONDS });

  return analytics;
}
