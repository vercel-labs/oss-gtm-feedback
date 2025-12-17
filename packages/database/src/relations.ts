import { relations } from "drizzle-orm/relations";

import {
  areas,
  entries,
  feedback,
  sfdcAccounts,
  sfdcOpportunities,
  users,
} from "./schema";

export const usersRelations = relations(users, ({ many }) => ({
  feedback: many(feedback),
  entries: many(entries),
}));

export const feedbackRelations = relations(feedback, ({ one, many }) => ({
  user: one(users, {
    fields: [feedback.creator],
    references: [users.id],
  }),
  entries: many(entries),
}));

export const entriesRelations = relations(entries, ({ one }) => ({
  user: one(users, {
    fields: [entries.creator],
    references: [users.id],
  }),
  feedback: one(feedback, {
    fields: [entries.feedbackId],
    references: [feedback.id],
  }),
  account: one(sfdcAccounts, {
    fields: [entries.accountId],
    references: [sfdcAccounts.id],
  }),
  opportunity: one(sfdcOpportunities, {
    fields: [entries.opportunityId],
    references: [sfdcOpportunities.id],
  }),
}));

export const areasRelations = relations(areas, () => ({}));

export const sfdcAccountsRelations = relations(sfdcAccounts, ({ many }) => ({
  opportunities: many(sfdcOpportunities),
  entries: many(entries),
}));

export const sfdcOpportunitiesRelations = relations(
  sfdcOpportunities,
  ({ one, many }) => ({
    account: one(sfdcAccounts, {
      fields: [sfdcOpportunities.accountId],
      references: [sfdcAccounts.id],
    }),
    entries: many(entries),
  }),
);
