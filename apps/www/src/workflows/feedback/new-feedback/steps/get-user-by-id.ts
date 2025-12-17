import { db } from "@feedback/db";

export async function getUserById(userId: string) {
  "use step";

  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, userId),
  });

  return user || null;
}
