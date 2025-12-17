import type {
  FeedbackItem,
  ProductArea,
  SfdcAccount,
  SfdcOpportunity,
  User,
} from "@feedback/db/types";

export type SearchType =
  | "account"
  | "opportunity"
  | "user"
  | "feedback"
  | "area";

export interface SearchResults {
  accounts: SearchResult<"account">;
  opportunities: SearchResult<"opportunity">;
  feedback: SearchResult<"feedback">;
  users: SearchResult<"user">;
  areas: SearchResult<"area">;
}

export interface SearchResult<T extends SearchType> {
  type: T;
  data: T extends "account"
    ? SfdcAccount[]
    : T extends "opportunity"
      ? SfdcOpportunity[]
      : T extends "feedback"
        ? FeedbackItem[]
        : T extends "user"
          ? User[]
          : T extends "area"
            ? ProductArea[]
            : never;
}
