import { arrayContains } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";

export async function getFeedbackIdsForArea(areaId: string) {
  const feedbackItems = await db.query.feedback.findMany({
    where: arrayContains(feedback.areaIds, [areaId]),
    columns: { id: true },
  });
  return feedbackItems.map((f) => f.id);
}
