import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

import type {
  areas,
  entries,
  feedback,
  feedbackStatusEnum,
  severityEnum,
  sfdcAccounts,
  sfdcOpportunities,
  users,
} from "./schema";

export type User = InferSelectModel<typeof users>;
export type NewUser = InferInsertModel<typeof users>;

export type FeedbackItem = InferSelectModel<typeof feedback>;
export type NewFeedbackItem = InferInsertModel<typeof feedback>;

export type Entry = InferSelectModel<typeof entries>;
export type NewEntry = InferInsertModel<typeof entries>;
export type EntryWithFeedback = Entry & {
  feedback: FeedbackItem;
};
export type EntryWithAccount = Entry & {
  account: SfdcAccount;
};
export type EntryWithFeedbackAndAccount = Entry & {
  feedback: FeedbackItem;
  account: SfdcAccount;
};
export type EntryWithUser = Entry & {
  user: User;
};
export type EntryWithUserAndAccount = EntryWithUser & {
  account: SfdcAccount;
};

export type SfdcAccount = InferSelectModel<typeof sfdcAccounts>;
export type SfdcOpportunity = InferSelectModel<typeof sfdcOpportunities>;

export type ProductArea = InferSelectModel<typeof areas>;
export type NewProductArea = InferInsertModel<typeof areas>;

export type SeverityGroup = Pick<Entry, "severity">;

export type Severity = (typeof severityEnum.enumValues)[number];
export type FeedbackStatus = (typeof feedbackStatusEnum.enumValues)[number];
