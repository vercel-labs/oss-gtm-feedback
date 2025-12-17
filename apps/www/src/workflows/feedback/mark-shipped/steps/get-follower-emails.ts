import { inArray } from "drizzle-orm";

import { db } from "@feedback/db";
import { users } from "@feedback/db/schema";

export async function getFollowerEmails(
  followerIds: string[],
): Promise<{ id: string; email: string }[]> {
  "use step";

  return db
    .select({ id: users.id, email: users.email })
    .from(users)
    .where(inArray(users.id, followerIds));
}
