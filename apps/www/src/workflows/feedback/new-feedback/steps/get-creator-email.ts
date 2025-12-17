import { db } from "@feedback/db";

export async function getCreatorEmail(creatorId: string) {
  "use step";

  const creator = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, creatorId),
    columns: { email: true },
  });

  return creator?.email || null;
}
