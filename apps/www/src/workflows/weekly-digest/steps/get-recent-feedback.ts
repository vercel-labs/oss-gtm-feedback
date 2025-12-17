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

  // Get all feedback from the date range
  const allFeedback = await db.query.feedback.findMany({
    where: (feedback, { and, gte, lte }) =>
      and(gte(feedback.createdAt, startDate), lte(feedback.createdAt, endDate)),
    orderBy: (feedback, { desc }) => [desc(feedback.createdAt)],
    with: {
      user: true,
      account: true,
      request: true,
    },
  });

  // Filter to unique by account, keeping the most recent feedback per account
  const seenAccounts = new Set<string>();
  const uniqueFeedback = [];

  for (const fb of allFeedback) {
    if (!seenAccounts.has(fb.accountId)) {
      seenAccounts.add(fb.accountId);
      uniqueFeedback.push(fb);
      if (uniqueFeedback.length >= limit) {
        break;
      }
    }
  }

  return uniqueFeedback;
}
