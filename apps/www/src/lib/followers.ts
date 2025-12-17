import { eq, sql } from "drizzle-orm";

import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";

/**
 * Add a user as a follower of a feedback item
 * Prevents duplicate followers using conditional SQL
 */
export async function followFeedback(feedbackId: string, userId: string) {
  await db
    .update(feedback)
    .set({
      followers: sql`
        CASE 
          WHEN ${userId} = ANY(${feedback.followers}) THEN ${feedback.followers}
          ELSE array_append(${feedback.followers}, ${userId})
        END
      `,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(feedback.id, feedbackId));
}

/**
 * Remove a user as a follower of a feedback item
 */
export async function unfollowFeedback(feedbackId: string, userId: string) {
  await db
    .update(feedback)
    .set({
      followers: sql`array_remove(${feedback.followers}, ${userId})`,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(feedback.id, feedbackId));
}
