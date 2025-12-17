"use server";

import { and, arrayContains, gte, inArray, lte } from "drizzle-orm";

import { db } from "@feedback/db";
import { entries, feedback } from "@feedback/db/schema";
import { getFeedbackIdsForArea } from "./helpers";

export interface AreaTrendMetrics {
  // Current period
  newRequests: number;
  newEntries: number;
  // Previous period (for comparison)
  prevRequests: number;
  prevEntries: number;
  // Calculated
  requestsChange: number | null; // percentage change, null if no previous data
  entriesChange: number | null;
}

export async function getAreaTrendMetrics(
  areaId: string,
  days: number = 7,
): Promise<AreaTrendMetrics> {
  const now = new Date();

  // Current period: last N days
  const currentEnd = new Date(now);
  currentEnd.setHours(23, 59, 59, 999);
  const currentStart = new Date(now);
  currentStart.setDate(now.getDate() - days);
  currentStart.setHours(0, 0, 0, 0);

  // Previous period: N days before that
  const prevEnd = new Date(currentStart);
  prevEnd.setMilliseconds(-1);
  const prevStart = new Date(prevEnd);
  prevStart.setDate(prevEnd.getDate() - days);
  prevStart.setHours(0, 0, 0, 0);

  // Get feedback IDs for this area
  const feedbackIds = await getFeedbackIdsForArea(areaId);

  // Current period: new feedback (requests) created in this area
  const currentFeedback = await db.query.feedback.findMany({
    where: and(
      arrayContains(feedback.areaIds, [areaId]),
      gte(feedback.createdAt, currentStart.toISOString()),
      lte(feedback.createdAt, currentEnd.toISOString()),
    ),
    columns: { id: true },
  });

  // Current period: new entries for feedback in this area
  const currentEntries =
    feedbackIds.length > 0
      ? await db.query.entries.findMany({
          where: and(
            inArray(entries.feedbackId, feedbackIds),
            gte(entries.createdAt, currentStart.toISOString()),
            lte(entries.createdAt, currentEnd.toISOString()),
          ),
          columns: { id: true },
        })
      : [];

  // Previous period: feedback
  const prevFeedback = await db.query.feedback.findMany({
    where: and(
      arrayContains(feedback.areaIds, [areaId]),
      gte(feedback.createdAt, prevStart.toISOString()),
      lte(feedback.createdAt, prevEnd.toISOString()),
    ),
    columns: { id: true },
  });

  // Previous period: entries
  const prevEntries =
    feedbackIds.length > 0
      ? await db.query.entries.findMany({
          where: and(
            inArray(entries.feedbackId, feedbackIds),
            gte(entries.createdAt, prevStart.toISOString()),
            lte(entries.createdAt, prevEnd.toISOString()),
          ),
          columns: { id: true },
        })
      : [];

  const newRequests = currentFeedback.length;
  const newEntries = currentEntries.length;
  const prevRequestsCount = prevFeedback.length;
  const prevEntriesCount = prevEntries.length;

  // Calculate percentage change
  const calcChange = (current: number, prev: number): number | null => {
    if (prev === 0) {
      return current > 0 ? 100 : null; // 100% increase if we have data now but didn't before
    }
    return Math.round(((current - prev) / prev) * 100);
  };

  return {
    newRequests,
    newEntries,
    prevRequests: prevRequestsCount,
    prevEntries: prevEntriesCount,
    requestsChange: calcChange(newRequests, prevRequestsCount),
    entriesChange: calcChange(newEntries, prevEntriesCount),
  };
}
