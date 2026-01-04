import { agent } from "@feedback/ai/agents";
import { db } from "@feedback/db";
import { users } from "@feedback/db/schema";

export async function getUserByEmail(
  email: string | null,
  submitterName?: string,
): Promise<string | null> {
  "use step";

  if (!email) {
    return null;
  }

  // Try to find existing user by exact email match first
  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.email, email),
  });

  if (user) {
    return user.id;
  }

  // Use AI to find potential matches
  // This handles cases where emails might be aliases or name variations
  const result = await agent.identity.generate({ email });
  const match = result.output;

  // Only return userId if confidence is >= 0.8
  if (match.confidence >= 0.8 && match.userId) {
    return match.userId;
  }

  // If no match found, create a new user
  // Use submitterName if provided, otherwise extract name from email
  const name =
    submitterName ||
    email
      .split("@")[0]
      .replace(/[._]/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase());

  const [newUser] = await db
    .insert(users)
    .values({
      email,
      name,
    })
    .returning()
    .then((rows) => rows);

  if (!newUser) {
    throw new Error("Failed to create new user");
  }

  return newUser.id;
}
