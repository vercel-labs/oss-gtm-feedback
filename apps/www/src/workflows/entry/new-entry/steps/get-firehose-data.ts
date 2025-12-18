import { db } from "@feedback/db";
import type {
  Entry,
  FeedbackItem,
  ProductArea,
  SfdcAccount,
  SfdcOpportunity,
  User,
} from "@feedback/db/types";

type FirehoseData = {
  entry: Entry;
  feedback: FeedbackItem;
  user: User;
  account: SfdcAccount;
  opportunity: SfdcOpportunity;
  areas: ProductArea[];
};

export async function getFirehoseData(entryId: string): Promise<FirehoseData> {
  "use step";

  const entry = await db.query.entries.findFirst({
    where: (entries, { eq }) => eq(entries.id, entryId),
  });

  if (entry == null) {
    throw new Error(
      "Unable to find entry in database to send to firehose feedback",
    );
  }

  const feedback = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, entry.feedbackId),
  });

  if (feedback == null) {
    throw new Error(
      "Unable to find feedback item in database to send to firehose feedback",
    );
  }

  if (entry.opportunityId == null) {
    throw new Error(
      "Unable to find opportunityId item in database to send to firehose feedback",
    );
  }

  const account = await db.query.sfdcAccounts.findFirst({
    where: (sfdcAccounts, { eq }) => eq(sfdcAccounts.id, entry.accountId),
  });

  const opportunity = await db.query.sfdcOpportunities.findFirst({
    where: (sfdcOpportunities, { eq }) =>
      eq(sfdcOpportunities.id, entry.opportunityId!),
  });

  if (account == null || opportunity == null) {
    throw new Error(
      "Unable to find account or opportunity in database to send to firehose feedback",
    );
  }

  const areas = await db.query.areas.findMany({
    where: (areas, { inArray }) => inArray(areas.id, feedback.areaIds),
  });

  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, entry.creator),
  });

  if (user == null) {
    throw new Error(
      "Unable to find user in database to send to firehose feedback",
    );
  }

  return { entry, feedback, user, account, opportunity, areas };
}
