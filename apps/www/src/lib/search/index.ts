import { db } from "@feedback/db";

import type { SearchResult } from "./types";

export async function queryAccounts(
  query: string,
  limit: number,
): Promise<SearchResult<"account">> {
  const accounts = await db.query.sfdcAccounts.findMany({
    where: (accounts, { ilike, eq, or }) =>
      or(eq(accounts.id, query), ilike(accounts.name, `%${query}%`)),
    orderBy: (accounts, { desc }) => [desc(accounts.arr)],
    limit: limit,
  });

  return {
    type: "account" as const,
    data: accounts,
  };
}

export async function queryFeedback(
  query: string,
  limit: number,
): Promise<SearchResult<"feedback">> {
  const feedback = await db.query.feedback.findMany({
    with: { user: true },
    where: (feedback, { or, ilike }) =>
      or(
        ilike(feedback.title, `%${query}%`),
        ilike(feedback.description, `%${query}%`),
      ),
    orderBy: (feedback, { desc }) => [desc(feedback.updatedAt)],
    limit: limit,
  });

  return {
    type: "feedback" as const,
    data: feedback,
  };
}

export async function queryUsers(
  query: string,
  limit: number,
): Promise<SearchResult<"user">> {
  const users = await db.query.users.findMany({
    where: (users, { or, ilike }) =>
      or(ilike(users.name, `%${query}%`), ilike(users.email, `%${query}%`)),
    limit: limit,
  });

  return {
    type: "user" as const,
    data: users,
  };
}

export async function queryAreas(
  query: string,
  limit: number,
): Promise<SearchResult<"area">> {
  const areas = await db.query.areas.findMany({
    where: (areas, { or, ilike }) =>
      or(
        ilike(areas.name, `%${query}%`),
        ilike(areas.slug, `%${query}%`),
        ilike(areas.description, `%${query}%`),
      ),
    limit: limit,
  });

  return {
    type: "area" as const,
    data: areas,
  };
}
