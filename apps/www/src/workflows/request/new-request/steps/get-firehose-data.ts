import { db } from "@feedback/db";
import type {
  Feedback,
  Request,
  ProductArea,
  SfdcAccount,
  SfdcOpportunity,
  User,
} from "@feedback/db/types";

type FirehoseData = {
  feedback: Feedback;
  request: Request;
  user: User;
  account: SfdcAccount;
  opportunity: SfdcOpportunity;
  areas: ProductArea[];
};

export async function getFirehoseData(
  feedbackId: string,
): Promise<FirehoseData> {
  "use step";

  const feedbackItem = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, feedbackId),
  });

  if (feedbackItem == null) {
    throw new Error("Unable to find feedback in database to send to firehose");
  }

  const request = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, feedbackItem.requestId),
  });

  if (request == null) {
    throw new Error("Unable to find request in database to send to firehose");
  }

  if (feedbackItem.opportunityId == null) {
    throw new Error(
      "Unable to find opportunityId in database to send to firehose",
    );
  }

  const account = await db.query.sfdcAccounts.findFirst({
    where: (sfdcAccounts, { eq }) =>
      eq(sfdcAccounts.id, feedbackItem.accountId),
  });

  const opportunity = await db.query.sfdcOpportunities.findFirst({
    where: (sfdcOpportunities, { eq }) =>
      eq(sfdcOpportunities.id, feedbackItem.opportunityId!),
  });

  if (account == null || opportunity == null) {
    throw new Error(
      "Unable to find account or opportunity in database to send to firehose",
    );
  }

  const areas = await db.query.areas.findMany({
    where: (areas, { inArray }) => inArray(areas.id, request.areaIds),
  });

  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, feedbackItem.creator),
  });

  if (user == null) {
    throw new Error("Unable to find user in database to send to firehose");
  }

  return { feedback: feedbackItem, request, user, account, opportunity, areas };
}
