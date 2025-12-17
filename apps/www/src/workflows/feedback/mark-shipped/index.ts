import { SERVER_ENV } from "@/lib/env.server";

import { getSlackUserIdByEmail } from "../../shared/slack/get-slack-user-id";
import { sendSlackDm } from "../../shared/send-slack-dm";
import { getFeedbackBySlug } from "./steps/get-feedback-by-slug";
import { updateFeedbackStatus } from "./steps/update-feedback-status";
import { getFollowerEmails } from "./steps/get-follower-emails";
import { generateShippedNotification } from "./steps/generate-shipped-notification";
import { generateEphemeralMessage } from "./steps/generate-ephemeral-message";

type Args = {
  slug: string;
};

type Result = {
  success: boolean;
  alreadyShipped?: boolean;
  feedbackId: string;
  feedbackTitle: string;
  ephemeralMessage: string;
  notifiedCount: number;
  totalFollowers: number;
  errors?: string[];
};

export async function markFeedbackShippedWorkflow(args: Args): Promise<Result> {
  "use workflow";

  const { slug } = args;

  // Step 1: Get the feedback item
  const feedbackItem = await getFeedbackBySlug(slug);

  if (!feedbackItem) {
    throw new Error(`No feedback found with slug: ${slug}`);
  }

  if (feedbackItem.status === "shipped") {
    return {
      success: true,
      alreadyShipped: true,
      feedbackId: feedbackItem.id,
      feedbackTitle: feedbackItem.title,
      ephemeralMessage: `*"${feedbackItem.title}"* is already marked as shipped.`,
      notifiedCount: 0,
      totalFollowers: 0,
    };
  }

  // Step 2: Update feedback status to shipped
  await updateFeedbackStatus(feedbackItem.id);

  // Step 3: Generate ephemeral confirmation message
  const ephemeralMessage = await generateEphemeralMessage(feedbackItem.title);

  // Step 4: Get followers, filtering out SYSTEM_USER_ID
  const followerIds = (feedbackItem.followers || []).filter(
    (id): id is string => !!id && id !== SERVER_ENV.SYSTEM_USER_ID,
  );

  // If no followers, return early
  if (followerIds.length === 0) {
    return {
      success: true,
      ephemeralMessage,
      notifiedCount: 0,
      totalFollowers: 0,
      feedbackId: feedbackItem.id,
      feedbackTitle: feedbackItem.title,
    };
  }

  // Get unique follower IDs
  const uniqueFollowerIds = [...new Set(followerIds)];

  // Step 5: Get follower emails
  const followerUsers = await getFollowerEmails(uniqueFollowerIds);

  if (followerUsers.length === 0) {
    return {
      success: true,
      ephemeralMessage,
      notifiedCount: 0,
      totalFollowers: 0,
      feedbackId: feedbackItem.id,
      feedbackTitle: feedbackItem.title,
    };
  }

  // Step 6: Generate notification message using AI
  const notificationMessage = await generateShippedNotification(
    feedbackItem.title,
    feedbackItem.slug || feedbackItem.id,
  );

  // Step 7: Send DMs to all followers
  let notifiedCount = 0;
  const errors: string[] = [];

  for (const user of followerUsers) {
    try {
      const slackUserId = await getSlackUserIdByEmail(user.email);
      if (slackUserId) {
        await sendSlackDm({ slackUserId, message: notificationMessage });
        notifiedCount++;
      } else {
        errors.push(`Could not find Slack user for email: ${user.email}`);
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      errors.push(`Failed to notify ${user.email}: ${errorMessage}`);
    }
  }

  return {
    success: true,
    feedbackId: feedbackItem.id,
    feedbackTitle: feedbackItem.title,
    ephemeralMessage,
    notifiedCount,
    totalFollowers: followerUsers.length,
    errors: errors.length > 0 ? errors : undefined,
  };
}
