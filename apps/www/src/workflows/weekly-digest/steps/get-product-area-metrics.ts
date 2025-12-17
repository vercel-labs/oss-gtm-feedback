import { db } from "@feedback/db";

export type ProductAreaMetric = {
  id: string;
  name: string;
  slug: string;
  requestCount: number;
  feedbackCount: number;
  arr: number;
  previousWeekRequestCount: number;
  previousWeekFeedbackCount: number;
  previousWeekArr: number;
};

export async function getProductAreaMetrics({
  startDate,
  endDate,
}: {
  startDate: string;
  endDate: string;
}) {
  "use step";

  // Calculate previous 7-day period for comparison
  const start = new Date(startDate);
  const end = new Date(endDate);
  const weekDuration = 7 * 24 * 60 * 60 * 1000;
  const previousPeriodStart = new Date(start.getTime() - weekDuration);
  const previousPeriodEnd = new Date(end.getTime() - weekDuration);

  // Get all product areas
  const allAreas = await db.query.areas.findMany({
    orderBy: (areas, { asc }) => [asc(areas.name)],
  });

  // Get requests from current week
  const currentWeekRequests = await db.query.requests.findMany({
    where: (requests, { and, gte, lte }) =>
      and(gte(requests.createdAt, startDate), lte(requests.createdAt, endDate)),
  });

  // Get feedback from current week
  const currentWeekFeedback = await db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(gte(feedback.createdAt, startDate), lte(feedback.createdAt, endDate)),
    with: {
      request: true,
    },
  });

  // Get requests from previous 7-day period
  const previousPeriodRequests = await db.query.requests.findMany({
    where: (requests, { and, gte, lte }) =>
      and(
        gte(requests.createdAt, previousPeriodStart.toISOString()),
        lte(requests.createdAt, previousPeriodEnd.toISOString()),
      ),
  });

  // Get feedback from previous 7-day period
  const previousPeriodFeedback = await db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(
        gte(feedback.createdAt, previousPeriodStart.toISOString()),
        lte(feedback.createdAt, previousPeriodEnd.toISOString()),
      ),
    with: {
      request: true,
    },
  });

  // Calculate metrics per area
  const metrics: ProductAreaMetric[] = [];

  for (const area of allAreas) {
    // Count requests for this area in current week
    const currentWeekRequestCount = currentWeekRequests.filter((r) =>
      r.areaIds.includes(area.id),
    ).length;

    // Count feedback for this area in current week
    const currentWeekFeedbackCount = currentWeekFeedback.filter((fb) =>
      fb.request.areaIds.includes(area.id),
    ).length;

    // Count requests for this area in previous period
    const previousPeriodRequestCount = previousPeriodRequests.filter((r) =>
      r.areaIds.includes(area.id),
    ).length;

    // Count feedback for this area in previous period
    const previousPeriodFeedbackCount = previousPeriodFeedback.filter((fb) =>
      fb.request.areaIds.includes(area.id),
    ).length;

    // Calculate ARR for current period (based on feedback created in this period)
    const currentPeriodAreaFeedback = currentWeekFeedback.filter((fb) =>
      fb.request.areaIds.includes(area.id),
    );
    let currentPeriodArr = 0;
    for (const fb of currentPeriodAreaFeedback) {
      if (fb.opportunityId) {
        const opportunity = await db.query.sfdcOpportunities.findFirst({
          where: (opp, { eq }) => eq(opp.id, fb.opportunityId ?? ""),
        });
        if (opportunity) {
          currentPeriodArr += opportunity.arr ?? 0;
        }
      }
    }

    // Calculate ARR for previous period (based on feedback created in that period)
    const previousPeriodAreaFeedback = previousPeriodFeedback.filter((fb) =>
      fb.request.areaIds.includes(area.id),
    );
    let previousPeriodArr = 0;
    for (const fb of previousPeriodAreaFeedback) {
      if (fb.opportunityId) {
        const opportunity = await db.query.sfdcOpportunities.findFirst({
          where: (opp, { eq }) => eq(opp.id, fb.opportunityId ?? ""),
        });
        if (opportunity) {
          previousPeriodArr += opportunity.arr ?? 0;
        }
      }
    }

    metrics.push({
      id: area.id,
      name: area.name,
      slug: area.slug ?? "",
      requestCount: currentWeekRequestCount,
      feedbackCount: currentWeekFeedbackCount,
      arr: currentPeriodArr,
      previousWeekRequestCount: previousPeriodRequestCount,
      previousWeekFeedbackCount: previousPeriodFeedbackCount,
      previousWeekArr: previousPeriodArr,
    });
  }

  // Sort by total activity (requests + feedback)
  return metrics.sort(
    (a, b) =>
      b.requestCount + b.feedbackCount - (a.requestCount + a.feedbackCount),
  );
}
