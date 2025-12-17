import { FatalError, sleep } from "workflow";
import { revalidatePath } from "next/cache";

import { trackEvent } from "../../shared/track-event";
import { getSlackUserIdByEmail } from "../../shared/slack/get-slack-user-id";
import { checkFeedbackExist } from "../../request/new-request/steps/check-feedback-exist";
import { sendDmToUser } from "./steps/send-dm-to-user";
import { getCreatorEmail } from "../../shared/get-creator-email";
import { getRequestMetadata } from "../../shared/get-request-metadata";
import { findRelatedRequests } from "../../request/new-request/steps/find-related-requests";
import { storeRequestEmbeddingStep } from "../../shared/store-request-embedding";

type Args = {
  requestId: string;
  slug: string;
  creatorId: string;
  areaIds: string[];
  title: string;
  description: string;
};

export async function newRequestWorkflow(args: Args) {
  "use workflow";

  const { areaIds, ...rest } = args;

  await Promise.all([
    revalidateRequestCache(args),
    trackEvent({ ...rest, type: "new-request", areaIds: areaIds.join(",") }),
    findRelatedRequests(args.requestId),
    storeRequestEmbeddingStep(
      args.requestId,
      args.title,
      args.description,
      args.areaIds,
    ),
  ]);

  // After workflow completes, wait 1 hour then check for feedback
  await sleep("1h");

  // Check if feedback exists for this request
  const hasFeedback = await checkFeedbackExist(args.requestId);

  if (!hasFeedback) {
    // Get creator's email
    const creatorEmail = await getCreatorEmail(args.creatorId);

    if (!creatorEmail) {
      throw new FatalError(
        `Could not find creator ${args.creatorId}, skipping DM`,
      );
    }

    // Get creator's Slack user ID
    const slackUserId = await getSlackUserIdByEmail(creatorEmail);
    if (!slackUserId) {
      throw new FatalError(
        `Could not find Slack user ID for email ${creatorEmail}, skipping DM`,
      );
    }

    // Get request for title and slug
    const request = await getRequestMetadata(args.requestId);

    if (!request) {
      throw new FatalError(
        `Could not find request ${args.requestId}, skipping DM`,
      );
    }

    // Send DM to creator
    await sendDmToUser(slackUserId, request.title, request.slug);
  }
}

async function revalidateRequestCache(args: Args) {
  "use step";

  const { slug } = args;

  revalidatePath(`/requests/${slug}`);
  revalidatePath("/requests");
}
