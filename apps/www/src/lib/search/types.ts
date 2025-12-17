import type {
  Request,
  ProductArea,
  SfdcAccount,
  SfdcOpportunity,
  User,
} from "@feedback/db/types";

export type SearchType =
  | "account"
  | "opportunity"
  | "user"
  | "request"
  | "area";

export interface SearchResults {
  accounts: SearchResult<"account">;
  opportunities: SearchResult<"opportunity">;
  requests: SearchResult<"request">;
  users: SearchResult<"user">;
  areas: SearchResult<"area">;
}

export interface SearchResult<T extends SearchType> {
  type: T;
  data: T extends "account"
    ? SfdcAccount[]
    : T extends "opportunity"
      ? SfdcOpportunity[]
      : T extends "request"
        ? Request[]
        : T extends "user"
          ? User[]
          : T extends "area"
            ? ProductArea[]
            : never;
}
