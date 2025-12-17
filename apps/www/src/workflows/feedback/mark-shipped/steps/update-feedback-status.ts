import { eq } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";

export async function updateFeedbackStatus(feedbackId: string) {
  "use step";

  await db
    .update(feedback)
    .set({
      status: "shipped",
      updatedAt: new Date().toISOString(),
    })
    .where(eq(feedback.id, feedbackId));
}
