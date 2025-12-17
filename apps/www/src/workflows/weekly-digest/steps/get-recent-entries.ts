import { db } from "@feedback/db";

export async function getRecentEntries({
  startDate,
  endDate,
  limit = 3,
}: {
  startDate: string;
  endDate: string;
  limit?: number;
}) {
  "use step";

  // Get all entries from the date range
  const allEntries = await db.query.entries.findMany({
    where: (entries, { and, gte, lte }) =>
      and(gte(entries.createdAt, startDate), lte(entries.createdAt, endDate)),
    orderBy: (entries, { desc }) => [desc(entries.createdAt)],
    with: {
      user: true,
      account: true,
      feedback: true,
    },
  });

  // Filter to unique by account, keeping the most recent entry per account
  const seenAccounts = new Set<string>();
  const uniqueEntries = [];

  for (const entry of allEntries) {
    if (!seenAccounts.has(entry.accountId)) {
      seenAccounts.add(entry.accountId);
      uniqueEntries.push(entry);
      if (uniqueEntries.length >= limit) {
        break;
      }
    }
  }

  return uniqueEntries;
}
