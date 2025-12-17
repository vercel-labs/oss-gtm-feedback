import { eq, sql } from "drizzle-orm";

import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";

/**
 * Add a user as a follower of a request
 * Prevents duplicate followers using conditional SQL
 */
export async function followRequest(requestId: string, userId: string) {
  await db
    .update(requests)
    .set({
      followers: sql`
        CASE 
          WHEN ${userId} = ANY(${requests.followers}) THEN ${requests.followers}
          ELSE array_append(${requests.followers}, ${userId})
        END
      `,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(requests.id, requestId));
}

/**
 * Remove a user as a follower of a request
 */
export async function unfollowRequest(requestId: string, userId: string) {
  await db
    .update(requests)
    .set({
      followers: sql`array_remove(${requests.followers}, ${userId})`,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(requests.id, requestId));
}
