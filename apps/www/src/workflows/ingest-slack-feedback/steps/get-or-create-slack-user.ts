import { db } from "@feedback/db";

export async function getUserBySlackName(
  slackUserId: string,
  slackUserName: string,
) {
  "use step";

  // Try to find existing user by Slack name in users table
  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.name, slackUserName),
  });

  if (user) {
    return user.id;
  }
}
