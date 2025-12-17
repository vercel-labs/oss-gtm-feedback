import { db } from "@feedback/db";

export async function getRecentRequests({
  startDate,
  endDate,
  limit = 3,
}: {
  startDate: string;
  endDate: string;
  limit?: number;
}) {
  "use step";

  return db.query.requests.findMany({
    where: (requests, { and, gte, lte }) =>
      and(gte(requests.createdAt, startDate), lte(requests.createdAt, endDate)),
    orderBy: (requests, { desc }) => [desc(requests.createdAt)],
    limit,
    with: {
      user: true,
    },
  });
}
