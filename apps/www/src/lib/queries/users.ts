"use server";

import { db } from "@feedback/db";

export async function getUserById(id: string) {
  // "use cache";
  // cacheTag(`user-${id}`);

  return db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, id),
  });
}
