import { SERVER_ENV } from "@/lib/env.server";

import { getSlackUserIdByEmail } from "../../shared/slack/get-slack-user-id";
import { sendSlackDm } from "../../shared/send-slack-dm";
import { getRequestBySlug } from "./steps/get-request-by-slug";
import { updateRequestStatus } from "../../feedback/mark-shipped/steps/update-request-status";
import { getFollowerEmails } from "../../feedback/mark-shipped/steps/get-follower-emails";
import { generateShippedNotification } from "../../feedback/mark-shipped/steps/generate-shipped-notification";
import { generateEphemeralMessage } from "../../feedback/mark-shipped/steps/generate-ephemeral-message";

type Args = {
  slug: string;
};

type Result = {
  success: boolean;
  alreadyShipped?: boolean;
  requestId: string;
  requestTitle: string;
  ephemeralMessage: string;
  notifiedCount: number;
  totalFollowers: number;
  errors?: string[];
};

export async function markRequestShippedWorkflow(args: Args): Promise<Result> {
  "use workflow";

  const { slug } = args;

  // Step 1: Get the request
  const request = await getRequestBySlug(slug);

  if (!request) {
    throw new Error(`No request found with slug: ${slug}`);
  }

  if (request.status === "shipped") {
    return {
      success: true,
      alreadyShipped: true,
      requestId: request.id,
      requestTitle: request.title,
      ephemeralMessage: `*"${request.title}"* is already marked as shipped.`,
      notifiedCount: 0,
      totalFollowers: 0,
    };
  }

  // Step 2: Update request status to shipped
  await updateRequestStatus(request.id);

  // Step 3: Generate ephemeral confirmation message
  const ephemeralMessage = await generateEphemeralMessage(request.title);

  // Step 4: Get followers, filtering out SYSTEM_USER_ID
  const followerIds = (request.followers || []).filter(
    (id): id is string => !!id && id !== SERVER_ENV.SYSTEM_USER_ID,
  );

  // If no followers, return early
  if (followerIds.length === 0) {
    return {
      success: true,
      ephemeralMessage,
      notifiedCount: 0,
      totalFollowers: 0,
      requestId: request.id,
      requestTitle: request.title,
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
      requestId: request.id,
      requestTitle: request.title,
    };
  }

  // Step 6: Generate notification message using AI
  const notificationMessage = await generateShippedNotification(
    request.title,
    request.slug || request.id,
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
    requestId: request.id,
    requestTitle: request.title,
    ephemeralMessage,
    notifiedCount,
    totalFollowers: followerUsers.length,
    errors: errors.length > 0 ? errors : undefined,
  };
}
