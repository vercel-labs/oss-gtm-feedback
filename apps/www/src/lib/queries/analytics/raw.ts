"use server";

import { startOfDay, subDays } from "date-fns";
import { and, arrayContains, gte, inArray, sql } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback, requests, sfdcAccounts, users } from "@feedback/db/schema";
import { redis } from "@feedback/redis";

import { getRequestIdsForArea } from "./helpers";

export interface MonthlyRequestData {
  monthStart: string;
  label: string;
  requestCount: number;
  feedbackCount: number;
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

export interface FeedbackData {
  totalFeedback: number;
  last30Days: number;
}

export interface RawAreaAnalytics {
  months: MonthlyRequestData[];
  creators: CreatorData[];
  severity: SeverityData;
  feedback: FeedbackData;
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
  const requestIds = await getRequestIdsForArea(areaId);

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

    const monthRequests = await db.query.requests.findMany({
      where: and(
        arrayContains(requests.areaIds, [areaId]),
        gte(requests.createdAt, monthStart.toISOString()),
        sql`${requests.createdAt} <= ${monthEnd.toISOString()}`,
      ),
      columns: { id: true },
    });

    let monthFeedback: { id: string }[] = [];
    if (requestIds.length > 0) {
      monthFeedback = await db.query.feedback.findMany({
        where: and(
          inArray(feedback.requestId, requestIds),
          gte(feedback.createdAt, monthStart.toISOString()),
          sql`${feedback.createdAt} <= ${monthEnd.toISOString()}`,
        ),
        columns: { id: true },
      });
    }

    months.push({
      monthStart: monthStart.toISOString(),
      label: formatMonthLabel(monthStart),
      requestCount: monthRequests.length,
      feedbackCount: monthFeedback.length,
    });
  }

  return months;
}

async function computeCreatorData(areaId: string): Promise<CreatorData[]> {
  const yearAgo = startOfDay(subDays(new Date(), 365));

  const requestItems = await db.query.requests.findMany({
    where: and(
      arrayContains(requests.areaIds, [areaId]),
      gte(requests.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true, creator: true },
  });

  const creatorCounts = new Map<string, number>();
  for (const item of requestItems) {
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
  const requestIds = await getRequestIdsForArea(areaId);

  if (requestIds.length === 0) {
    return { high: 0, medium: 0, low: 0, highArr: 0, mediumArr: 0, lowArr: 0 };
  }

  const areaFeedback = await db.query.feedback.findMany({
    where: and(
      inArray(feedback.requestId, requestIds),
      gte(feedback.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true, severity: true, accountId: true },
  });

  const severityCounts = { high: 0, medium: 0, low: 0 };
  const accountsBySeverity: Record<string, Set<string>> = {
    high: new Set(),
    medium: new Set(),
    low: new Set(),
  };

  for (const fb of areaFeedback) {
    severityCounts[fb.severity]++;
    accountsBySeverity[fb.severity].add(fb.accountId);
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

async function computeFeedbackData(areaId: string): Promise<FeedbackData> {
  const requestIds = await getRequestIdsForArea(areaId);

  if (requestIds.length === 0) {
    return { totalFeedback: 0, last30Days: 0 };
  }

  const yearAgo = startOfDay(subDays(new Date(), 365));
  const thirtyDaysAgo = startOfDay(subDays(new Date(), 30));

  const totalFeedbackResult = await db.query.feedback.findMany({
    where: and(
      inArray(feedback.requestId, requestIds),
      gte(feedback.createdAt, yearAgo.toISOString()),
    ),
    columns: { id: true },
  });

  const last30DaysResult = await db.query.feedback.findMany({
    where: and(
      inArray(feedback.requestId, requestIds),
      gte(feedback.createdAt, thirtyDaysAgo.toISOString()),
    ),
    columns: { id: true },
  });

  return {
    totalFeedback: totalFeedbackResult.length,
    last30Days: last30DaysResult.length,
  };
}

export async function computeAreaRawAnalytics(
  areaId: string,
): Promise<RawAreaAnalytics> {
  const [months, creators, severity, feedbackData] = await Promise.all([
    computeMonthlyData(areaId),
    computeCreatorData(areaId),
    computeSeverityData(areaId),
    computeFeedbackData(areaId),
  ]);

  return {
    months,
    creators,
    severity,
    feedback: feedbackData,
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
