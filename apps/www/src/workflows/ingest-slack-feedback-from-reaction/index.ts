import { createHook } from "workflow";
import { getBaseUrl } from "@/lib/get-base-url";
import { trackEvent } from "../shared/track-event";
import { getSlackUserEmail } from "../shared/slack/get-slack-user-email";
import { getSlackMessages } from "../shared/slack/get-messages";
import { getAllFeedbackItems } from "../shared/get-all-feedback-items";
import { semanticSearchFeedback } from "../shared/semantic-search-feedback";
import { createNewFeedbackFromCustomerPain } from "../shared/create-new-feedback";
import { getAllProductAreas } from "../shared/get-all-product-areas";
import { getUserByEmail } from "../shared/get-user-by-email";
import { summarizeMessages } from "./steps/summarize-messages";
import { postSlackMessage } from "./steps/post-slack-message";
import { generateFeedbackProposal } from "./steps/generate-feedback-proposal";
import { getFeedbackSlug } from "./steps/get-feedback-slug";
import { generateMatchMessage } from "./steps/generate-match-message";
import { generateProposalMessage } from "./steps/generate-proposal-message";
import { generateCreatedMessage } from "./steps/generate-created-message";

type Args = {
  channel: string;
  message_ts: string;
  thread_ts: string | null;
  user_id: string;
  user_name: string;
};

export async function ingestSlackFeedbackFromReactionWorkflow(args: Args) {
  "use workflow";

  const { channel, message_ts, thread_ts, user_id, user_name } = args;

  // Step 1: Fetch messages (thread or single message)
  const messages = await getSlackMessages({
    channel,
    message_ts,
    thread_ts: thread_ts || null,
  });

  if (messages.length === 0) {
    throw new Error("No messages found");
  }

  // Determine actual thread_ts from messages
  // If first message has thread_ts, use it (already in a thread)
  // If multiple messages, use first message ts as thread root
  // If single message not in a thread, use message_ts to create a thread on that message
  const actual_thread_ts =
    messages[0].thread_ts ||
    (messages.length > 1 ? messages[0].ts : message_ts);

  // Step 2: Summarize messages
  const summary = await summarizeMessages(messages);

  // Step 3: Get user email and user ID
  const userEmail = await getSlackUserEmail(user_id);
  const userId = await getUserByEmail(userEmail, user_name);

  if (!userId) {
    throw new Error("Failed to get or create user");
  }

  // Step 4: Get all feedback items
  const allFeedbackItems = await getAllFeedbackItems();

  // Step 5: Semantic search feedback
  // Use stricter context for reaction workflow - only match if it's the exact same issue
  const searchResult = await semanticSearchFeedback(
    summary.painDescription,
    allFeedbackItems,
    {
      context: `IMPORTANT: This is for matching Slack thread content to existing feedback. Be conservative and accurate - only match when the query describes the EXACT SAME feature, issue, or problem. If it's not a clear match, it's better to return no matches so new feedback can be created. Only include matches where the core problem/feature is truly the same.`,
    },
  );

  const CONFIDENCE_THRESHOLD = 0.8;
  const topMatch = searchResult.matches[0];
  const matchResult = topMatch
    ? {
        feedbackId: topMatch.feedbackId,
        confidence: topMatch.confidence,
        reason: topMatch.reason,
      }
    : { feedbackId: null, confidence: 0, reason: undefined };

  // Step 6: Check if match found
  if (
    matchResult.feedbackId &&
    matchResult.confidence >= CONFIDENCE_THRESHOLD
  ) {
    // Match found - get slug and return feedback link
    const slug = await getFeedbackSlug(matchResult.feedbackId);
    const baseUrl = getBaseUrl();
    const feedbackUrl = slug
      ? `${baseUrl}/requests/${slug}`
      : `${baseUrl}/requests/${matchResult.feedbackId}`;

    // Get feedback title from search result
    const feedbackTitle = topMatch.title || "Feedback";

    // Generate AI-powered match message
    const matchMessage = await generateMatchMessage({
      feedbackUrl,
      feedbackTitle,
      summary: summary.summary,
    });

    const messageWithCTA = `${matchMessage}\n\n💡 You can use \`/add\` to add feedback for this feature request.`;

    await postSlackMessage({
      channel,
      thread_ts: actual_thread_ts,
      text: messageWithCTA,
    });

    await trackEvent({
      type: "feedback-matched-from-reaction",
      feedbackId: matchResult.feedbackId,
      confidence: matchResult.confidence,
      user_id,
    });

    return {
      status: "matched",
      feedbackId: matchResult.feedbackId,
      confidence: matchResult.confidence,
    };
  }

  // Step 7: No match found - generate title and description
  const productAreas = await getAllProductAreas();
  const { title, description } = await generateFeedbackProposal({
    customerPain: summary.painDescription,
    productAreas,
  });

  // Step 8: Generate conversational proposal message
  const proposalMessage = await generateProposalMessage({
    summary: summary.summary,
  });

  // Step 9: Create workflow hook for approval
  const token = `feedback_approval:${channel}:${message_ts}`;
  const hook = createHook<{ approved: boolean }>({ token });

  // Step 10: Send approval UI to Slack thread
  const approvalBlocks = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: `${proposalMessage}\n\n*Title:* ${title}\n\n*Description:* ${description}`,
      },
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Approve",
            emoji: true,
          },
          style: "primary",
          action_id: "feedback_approval_approve",
          value: `${token}:approve`,
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Ignore",
            emoji: true,
          },
          action_id: "feedback_approval_ignore",
          value: `${token}:ignore`,
        },
      ],
    },
  ];

  await postSlackMessage({
    channel,
    thread_ts: actual_thread_ts,
    text: proposalMessage,
    blocks: approvalBlocks,
  });

  // Step 11: Await hook response
  const approval = await hook;

  // Step 12: If approved, create feedback
  if (approval.approved) {
    const newFeedback = await createNewFeedbackFromCustomerPain({
      customerPain: summary.painDescription,
      productAreas,
      metadata: {
        matchConfidence: matchResult.confidence,
        matchReason: matchResult.reason,
        matchType: "new_feedback",
        source: "slack_reaction",
        summary: summary.summary,
        isCustomerSpecific: summary.isCustomerSpecific,
        slackChannel: channel,
        slackMessageTs: message_ts,
        slackThreadTs: actual_thread_ts,
        slackUserId: user_id,
      },
    });

    const baseUrl = getBaseUrl();
    const feedbackUrl = newFeedback.slug
      ? `${baseUrl}/requests/${newFeedback.slug}`
      : `${baseUrl}/requests/${newFeedback.id}`;

    // Generate AI-powered creation message
    const createdMessage = await generateCreatedMessage({
      feedbackUrl,
      feedbackTitle: title,
    });

    // Append CTA about submitting feedback
    const messageWithCTA = `${createdMessage}\n\n💡 Use \`/submit\` to add a customer entry for this feedback.`;

    await postSlackMessage({
      channel,
      text: messageWithCTA,
      thread_ts: actual_thread_ts,
    });

    await trackEvent({
      user_id,
      feedbackId: newFeedback.id,
      type: "feedback-created-from-reaction",
    });

    return { status: "created", feedbackId: newFeedback.id, feedbackUrl };
  }

  // Step 13: Ignored
  await trackEvent({ type: "feedback-ignored-from-reaction", user_id });

  return { status: "ignored" };
}
