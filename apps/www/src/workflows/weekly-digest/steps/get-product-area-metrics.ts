import { db } from "@feedback/db";

export type ProductAreaMetric = {
  id: string;
  name: string;
  slug: string;
  feedbackCount: number;
  entriesCount: number;
  arr: number;
  previousWeekFeedbackCount: number;
  previousWeekEntriesCount: number;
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

  // Get feedback items from current week
  const currentWeekFeedback = await db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(gte(feedback.createdAt, startDate), lte(feedback.createdAt, endDate)),
  });

  // Get entries from current week
  const currentWeekEntries = await db.query.entries.findMany({
    where: (entries, { and, gte, lte }) =>
      and(gte(entries.createdAt, startDate), lte(entries.createdAt, endDate)),
    with: {
      feedback: true,
    },
  });

  // Get feedback items from previous 7-day period
  const previousPeriodFeedback = await db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(
        gte(feedback.createdAt, previousPeriodStart.toISOString()),
        lte(feedback.createdAt, previousPeriodEnd.toISOString()),
      ),
  });

  // Get entries from previous 7-day period
  const previousPeriodEntries = await db.query.entries.findMany({
    where: (entries, { and, gte, lte }) =>
      and(
        gte(entries.createdAt, previousPeriodStart.toISOString()),
        lte(entries.createdAt, previousPeriodEnd.toISOString()),
      ),
    with: {
      feedback: true,
    },
  });

  // Calculate metrics per area
  const metrics: ProductAreaMetric[] = [];

  for (const area of allAreas) {
    // Count feedback items for this area in current week
    const currentWeekFeedbackCount = currentWeekFeedback.filter((f) =>
      f.areaIds.includes(area.id),
    ).length;

    // Count entries for this area in current week
    const currentWeekEntriesCount = currentWeekEntries.filter((e) =>
      e.feedback.areaIds.includes(area.id),
    ).length;

    // Count feedback items for this area in previous period
    const previousPeriodFeedbackCount = previousPeriodFeedback.filter((f) =>
      f.areaIds.includes(area.id),
    ).length;

    // Count entries for this area in previous period
    const previousPeriodEntriesCount = previousPeriodEntries.filter((e) =>
      e.feedback.areaIds.includes(area.id),
    ).length;

    // Calculate ARR for current period (based on entries created in this period)
    const currentPeriodAreaEntries = currentWeekEntries.filter((e) =>
      e.feedback.areaIds.includes(area.id),
    );
    let currentPeriodArr = 0;
    for (const entry of currentPeriodAreaEntries) {
      if (entry.opportunityId) {
        const opportunity = await db.query.sfdcOpportunities.findFirst({
          where: (opp, { eq }) => eq(opp.id, entry.opportunityId ?? ""),
        });
        if (opportunity) {
          currentPeriodArr += opportunity.arr ?? 0;
        }
      }
    }

    // Calculate ARR for previous period (based on entries created in that period)
    const previousPeriodAreaEntries = previousPeriodEntries.filter((e) =>
      e.feedback.areaIds.includes(area.id),
    );
    let previousPeriodArr = 0;
    for (const entry of previousPeriodAreaEntries) {
      if (entry.opportunityId) {
        const opportunity = await db.query.sfdcOpportunities.findFirst({
          where: (opp, { eq }) => eq(opp.id, entry.opportunityId ?? ""),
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
      feedbackCount: currentWeekFeedbackCount,
      entriesCount: currentWeekEntriesCount,
      arr: currentPeriodArr,
      previousWeekFeedbackCount: previousPeriodFeedbackCount,
      previousWeekEntriesCount: previousPeriodEntriesCount,
      previousWeekArr: previousPeriodArr,
    });
  }

  // Sort by total activity (feedback + entries)
  return metrics.sort(
    (a, b) =>
      b.feedbackCount + b.entriesCount - (a.feedbackCount + a.entriesCount),
  );
}
