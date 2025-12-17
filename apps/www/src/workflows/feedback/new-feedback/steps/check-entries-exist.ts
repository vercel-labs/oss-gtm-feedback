import { db } from "@feedback/db";

export async function checkEntriesExist(feedbackId: string): Promise<boolean> {
  "use step";

  const existingEntries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.feedbackId, feedbackId),
    columns: { id: true },
    limit: 1,
  });

  return existingEntries.length > 0;
}
