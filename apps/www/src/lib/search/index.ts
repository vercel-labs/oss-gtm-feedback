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

export async function queryRequests(
  query: string,
  limit: number,
): Promise<SearchResult<"request">> {
  const requestItems = await db.query.requests.findMany({
    with: { user: true },
    where: (requests, { or, ilike }) =>
      or(
        ilike(requests.title, `%${query}%`),
        ilike(requests.description, `%${query}%`),
      ),
    orderBy: (requests, { desc }) => [desc(requests.updatedAt)],
    limit: limit,
  });

  return {
    type: "request" as const,
    data: requestItems,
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
