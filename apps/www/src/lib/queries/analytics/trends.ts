"use server";

import { and, arrayContains, gte, inArray, lte } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback, requests } from "@feedback/db/schema";
import { getRequestIdsForArea } from "./helpers";

export interface AreaTrendMetrics {
  // Current period
  newRequests: number;
  newFeedback: number;
  // Previous period (for comparison)
  prevRequests: number;
  prevFeedback: number;
  // Calculated
  requestsChange: number | null; // percentage change, null if no previous data
  feedbackChange: number | null;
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

  // Get request IDs for this area
  const requestIds = await getRequestIdsForArea(areaId);

  // Current period: new requests created in this area
  const currentRequests = await db.query.requests.findMany({
    where: and(
      arrayContains(requests.areaIds, [areaId]),
      gte(requests.createdAt, currentStart.toISOString()),
      lte(requests.createdAt, currentEnd.toISOString()),
    ),
    columns: { id: true },
  });

  // Current period: new feedback for requests in this area
  const currentFeedback =
    requestIds.length > 0
      ? await db.query.feedback.findMany({
          where: and(
            inArray(feedback.requestId, requestIds),
            gte(feedback.createdAt, currentStart.toISOString()),
            lte(feedback.createdAt, currentEnd.toISOString()),
          ),
          columns: { id: true },
        })
      : [];

  // Previous period: requests
  const prevRequests = await db.query.requests.findMany({
    where: and(
      arrayContains(requests.areaIds, [areaId]),
      gte(requests.createdAt, prevStart.toISOString()),
      lte(requests.createdAt, prevEnd.toISOString()),
    ),
    columns: { id: true },
  });

  // Previous period: feedback
  const prevFeedback =
    requestIds.length > 0
      ? await db.query.feedback.findMany({
          where: and(
            inArray(feedback.requestId, requestIds),
            gte(feedback.createdAt, prevStart.toISOString()),
            lte(feedback.createdAt, prevEnd.toISOString()),
          ),
          columns: { id: true },
        })
      : [];

  const newRequestsCount = currentRequests.length;
  const newFeedbackCount = currentFeedback.length;
  const prevRequestsCount = prevRequests.length;
  const prevFeedbackCount = prevFeedback.length;

  // Calculate percentage change
  const calcChange = (current: number, prev: number): number | null => {
    if (prev === 0) {
      return current > 0 ? 100 : null; // 100% increase if we have data now but didn't before
    }
    return Math.round(((current - prev) / prev) * 100);
  };

  return {
    newRequests: newRequestsCount,
    newFeedback: newFeedbackCount,
    prevRequests: prevRequestsCount,
    prevFeedback: prevFeedbackCount,
    requestsChange: calcChange(newRequestsCount, prevRequestsCount),
    feedbackChange: calcChange(newFeedbackCount, prevFeedbackCount),
  };
}
