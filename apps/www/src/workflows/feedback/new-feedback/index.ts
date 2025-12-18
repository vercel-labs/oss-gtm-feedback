import { FatalError, sleep } from "workflow";
import { updateFeedbackTags, updateTags } from "@/lib/update-tags";

import { trackEvent } from "../../shared/track-event";
import { getSlackUserIdByEmail } from "../../shared/slack/get-slack-user-id";
import { checkEntriesExist } from "./steps/check-entries-exist";
import { sendDmToUser } from "./steps/send-dm-to-user";
import { getCreatorEmail } from "./steps/get-creator-email";
import { getFeedbackMetadata } from "./steps/get-feedback-metadata";
import { findRelatedFeedback } from "./steps/find-related-feedback";
import { storeFeedbackEmbeddingStep } from "../../shared/store-feedback-embedding";

type Args = {
  feedbackId: string;
  slug: string;
  creatorId: string;
  areaIds: string[];
  title: string;
  description: string;
};

export async function newFeedbackWorkflow(args: Args) {
  "use workflow";

  const { areaIds, ...rest } = args;

  await Promise.all([
    revalidateFeedbackCache(args),
    trackEvent({ ...rest, type: "new-feedback", areaIds: areaIds.join(",") }),
    findRelatedFeedback(args.feedbackId),
    storeFeedbackEmbeddingStep(
      args.feedbackId,
      args.title,
      args.description,
      args.areaIds,
    ),
  ]);

  // After workflow completes, wait 1 hour then check for entries
  await sleep("1h");

  // Check if entries exist for this feedback
  const hasEntries = await checkEntriesExist(args.feedbackId);

  if (!hasEntries) {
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

    // Get feedback item for title and slug
    const feedbackItem = await getFeedbackMetadata(args.feedbackId);

    if (!feedbackItem) {
      throw new FatalError(
        `Could not find feedback item ${args.feedbackId}, skipping DM`,
      );
    }

    // Send DM to creator
    await sendDmToUser(
      slackUserId,
      feedbackItem.title,
      feedbackItem.slug,
      args.feedbackId,
    );
  }
}

async function revalidateFeedbackCache(args: Args) {
  "use step";

  const { feedbackId, slug, creatorId, areaIds } = args;

  updateFeedbackTags(feedbackId, slug, areaIds, true);
  updateTags([`feedback-${creatorId}`], true);
}
