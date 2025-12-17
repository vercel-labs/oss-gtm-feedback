import { db } from "@feedback/db";

export async function getRecentFeedback({
  startDate,
  endDate,
  limit = 3,
}: {
  startDate: string;
  endDate: string;
  limit?: number;
}) {
  "use step";

  return db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(gte(feedback.createdAt, startDate), lte(feedback.createdAt, endDate)),
    orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
    limit,
    with: {
      user: true,
    },
  });
}
