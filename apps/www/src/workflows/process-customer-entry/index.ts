import { createHook } from "workflow";
import { getAllFeedbackItems } from "../shared/get-all-feedback-items";
import { semanticSearchFeedback } from "../shared/semantic-search-feedback";
import { createEntryForFeedback } from "../shared/create-entry-for-feedback";
import { createNewFeedbackFromCustomerPain } from "../shared/create-new-feedback";
import { getAllProductAreas } from "../shared/get-all-product-areas";
import { trackEvent } from "../shared/track-event";
import { followFeedbackStep } from "../shared/follow-feedback";
import { sendSlackDm } from "../shared/send-slack-dm";
import { getFeedbackMetadata } from "../feedback/new-feedback/steps/get-feedback-metadata";
import { getCreatorEmail } from "../feedback/new-feedback/steps/get-creator-email";
import { getSlackUserIdByEmail } from "../shared/slack/get-slack-user-id";
import { getBaseUrl } from "@/lib/get-base-url";
import { deleteUnprocessedEntryStep } from "./steps";
import { generateDmMessage } from "./steps/generate-dm-message";
import { generateEntryMatchApprovalMessage } from "./steps/generate-entry-match-approval-message";
import { sendEntryMatchApprovalDm } from "./steps/send-entry-match-approval-dm";
import { getFeedbackSlug } from "../ingest-slack-feedback-from-reaction/steps/get-feedback-slug";
import { generateHighConfidenceMessage } from "./steps/generate-high-confidence-message";
import { updateSlackMessage } from "./steps/update-slack-message";

type Args = {
  customerPain: string;
  severity: "low" | "medium" | "high";
  accountId: string;
  opportunityId: string;
  links: string[];
  userId: string;
  source: "slack" | "ui";
  submitterName?: string;
  submittedBy?: string;
  entryId?: string; // Optional ID for unprocessed entry in Redis
};

/**
 * Gets the Slack user ID based on the entry source.
 * For Slack sources, uses the submittedBy value directly.
 * For UI sources, looks up the user's email and then their Slack user ID.
 */
async function getSlackUserId({
  source,
  submittedBy,
  userId,
}: {
  source: "slack" | "ui";
  submittedBy?: string;
  userId: string;
}): Promise<string | null> {
  if (source === "slack" && submittedBy) {
    return submittedBy;
  }

  if (source === "ui") {
    const userEmail = await getCreatorEmail(userId);
    if (userEmail) {
      // return await getSlackUserIdByEmail(userEmail);
      return await getSlackUserIdByEmail(
        userEmail === "garrett.tolbert@vercel.com"
          ? "garrett@vercel.com"
          : userEmail,
      );
    }
  }

  return null;
}

export async function processCustomerEntry(args: Args) {
  "use workflow";

  const {
    customerPain,
    severity,
    accountId,
    opportunityId,
    links,
    userId,
    source,
    submitterName,
    submittedBy,
    entryId,
  } = args;

  try {
    // Step 1: Get all feedback items
    const allFeedbackItems = await getAllFeedbackItems();

    // Step 2: Use semantic search (embeddings + AI) to match customer pain to existing feedback
    const searchResult = await semanticSearchFeedback(
      customerPain,
      allFeedbackItems,
    );

    console.log({ searchResult });

    const AUTO_MATCH_THRESHOLD = 0.9;
    const APPROVAL_THRESHOLD = 0.8;
    let feedbackId: string;

    // Get top match from results (maintains existing behavior of single match)
    const topMatch = searchResult.matches[0];
    const matchResult = topMatch
      ? {
          feedbackId: topMatch.feedbackId,
          confidence: topMatch.confidence,
          reason: topMatch.reason,
          title: topMatch.title,
        }
      : {
          confidence: 0,
          feedbackId: null,
          title: undefined,
          reason: undefined,
        };

    // Step 3: Handle three confidence tiers
    if (
      matchResult.feedbackId &&
      matchResult.confidence >= AUTO_MATCH_THRESHOLD
    ) {
      // Step 3a: Auto-add entry (high confidence >= 0.9)
      feedbackId = matchResult.feedbackId;
      await createEntryForFeedback({
        feedbackId,
        userId,
        severity,
        accountId,
        opportunityId,
        customerPain,
        links,
        metadata: {
          confidence: matchResult.confidence,
          reason: matchResult.reason,
          matchType: "existing_feedback",
        },
      });

      await followFeedbackStep(feedbackId, userId);

      // Send AI-generated confirmation DM for high confidence auto-add
      try {
        const slackUserId = await getSlackUserId({
          source,
          submittedBy,
          userId,
        });

        if (slackUserId) {
          const feedbackMetadata = await getFeedbackMetadata(feedbackId);
          const baseUrl = getBaseUrl();
          const feedbackUrl = feedbackMetadata?.slug
            ? `${baseUrl}/requests/${feedbackMetadata.slug}`
            : `${baseUrl}/requests/${feedbackId}`;

          // AI-generated message for high confidence auto-add
          const message = await generateHighConfidenceMessage({
            feedbackUrl,
            feedbackTitle: feedbackMetadata?.title,
          });

          await sendSlackDm({ slackUserId, message });
        }
      } catch (error) {
        console.error("Failed to send confirmation DM:", error);
      }
    } else if (
      matchResult.feedbackId &&
      matchResult.confidence >= APPROVAL_THRESHOLD
    ) {
      // Step 3b: Require approval (medium confidence 0.8-0.9)
      // Get Slack user ID for sending approval DM
      const slackUserId = await getSlackUserId({ source, submittedBy, userId });

      // Only proceed with approval flow if we have a Slack user ID
      if (slackUserId && matchResult.feedbackId) {
        // Get feedback slug for URL
        const slug = await getFeedbackSlug(matchResult.feedbackId);
        const baseUrl = getBaseUrl();
        const feedbackUrl = slug
          ? `${baseUrl}/requests/${slug}`
          : `${baseUrl}/requests/${matchResult.feedbackId}`;

        // Generate approval message
        const approvalMessage = await generateEntryMatchApprovalMessage({
          feedbackUrl,
          feedbackTitle: matchResult.title || "Feedback",
          customerPain,
        });

        // Create hook for approval
        const token = `entry_match_approval:${userId}:${Date.now()}`;
        const hook = createHook<{
          approved: boolean;
          messageTs?: string;
          channelId?: string;
          originalText?: string;
        }>({ token });

        // Send approval DM
        await sendEntryMatchApprovalDm({
          token,
          slackUserId,
          message: approvalMessage,
        });

        // Wait for user response
        const approval = await hook;

        if (approval.approved && matchResult.feedbackId) {
          // User approved - add entry to matched feedback
          feedbackId = matchResult.feedbackId;
          await createEntryForFeedback({
            feedbackId,
            userId,
            severity,
            accountId,
            opportunityId,
            customerPain,
            links,
            metadata: {
              confidence: matchResult.confidence,
              reason: matchResult.reason,
              matchType: "existing_feedback",
              approved: true,
            },
          });

          await followFeedbackStep(feedbackId, userId);

          // Update the original message to show "Added" instead of sending a thread reply
          if (
            approval.messageTs &&
            approval.channelId &&
            approval.originalText
          ) {
            try {
              await updateSlackMessage({
                channel: approval.channelId,
                ts: approval.messageTs,
                text: "✅ Added",
                originalText: approval.originalText,
              });
            } catch (error) {
              console.error("Failed to update Slack message:", error);
            }
          }
        } else {
          // User declined - create new feedback
          const productAreas = await getAllProductAreas();
          const newFeedback = await createNewFeedbackFromCustomerPain({
            customerPain,
            productAreas,
            metadata: {
              matchConfidence: matchResult.confidence,
              matchReason: matchResult.reason,
              matchType: "new_feedback",
              declinedMatch: true,
              ...(matchResult.feedbackId
                ? { declinedMatchFeedbackId: matchResult.feedbackId }
                : {}),
            },
          });

          feedbackId = newFeedback.id;

          await createEntryForFeedback({
            feedbackId,
            userId,
            severity,
            accountId,
            opportunityId,
            customerPain,
            links,
            metadata: {
              matchConfidence: matchResult.confidence,
              matchReason: matchResult.reason,
              matchType: "new_feedback",
              declinedMatch: true,
            },
          });

          await followFeedbackStep(feedbackId, userId);

          // Update the original message to show "Created new feedback" instead of sending a thread reply
          if (
            approval.messageTs &&
            approval.channelId &&
            approval.originalText
          ) {
            try {
              await updateSlackMessage({
                channel: approval.channelId,
                ts: approval.messageTs,
                text: "✅ Created new feedback",
                originalText: approval.originalText,
              });
            } catch (error) {
              console.error("Failed to update Slack message:", error);
            }
          }
        }
      } else {
        // No Slack user ID - fall back to creating new feedback
        const productAreas = await getAllProductAreas();
        const newFeedback = await createNewFeedbackFromCustomerPain({
          customerPain,
          productAreas,
          metadata: {
            matchConfidence: matchResult.confidence,
            matchReason: matchResult.reason,
            matchType: "new_feedback",
          },
        });

        feedbackId = newFeedback.id;

        await createEntryForFeedback({
          feedbackId,
          userId,
          severity,
          accountId,
          opportunityId,
          customerPain,
          links,
          metadata: {
            matchConfidence: matchResult.confidence,
            matchReason: matchResult.reason,
            matchType: "new_feedback",
          },
        });

        await followFeedbackStep(feedbackId, userId);
      }
    } else {
      // Step 3b: Create new feedback item and entry
      // Get all product areas for AI to assign
      const productAreas = await getAllProductAreas();
      const newFeedback = await createNewFeedbackFromCustomerPain({
        customerPain,
        productAreas,
        metadata: {
          matchConfidence: matchResult.confidence,
          matchReason: matchResult.reason,
          matchType: "new_feedback",
        },
      });

      feedbackId = newFeedback.id;

      await createEntryForFeedback({
        feedbackId,
        userId,
        severity,
        accountId,
        opportunityId,
        customerPain,
        links,
        metadata: {
          matchConfidence: matchResult.confidence,
          matchReason: matchResult.reason,
          matchType: "new_feedback",
        },
      });

      // Auto-follow feedback for both UI and Slack entries
      // (userId is now properly resolved for Slack entries via email lookup)
      await followFeedbackStep(feedbackId, userId);
    }

    // Step 4: Track event based on source
    const eventType =
      source === "slack"
        ? "feedback-created-from-slack"
        : "feedback-created-from-ui";

    await trackEvent({
      type: eventType,
      feedbackId,
      severity,
      accountId,
      opportunityId,
      ...(source === "slack" && submittedBy && submitterName
        ? { submittedBy, submitterName }
        : {}),
    });

    // Clean up unprocessed entry from Redis on success (if entryId was provided)
    if (entryId) {
      await deleteUnprocessedEntryStep(entryId);
    }

    // Step 5: Send DM to Slack user (for both Slack and UI sources)
    try {
      const feedbackMetadata = await getFeedbackMetadata(feedbackId);

      const slackUserId = await getSlackUserId({ source, submittedBy, userId });

      // Send DM if we have a Slack user ID
      // Skip DM if this was an approval flow (already sent DM in thread) or high confidence auto-add (already sent simple confirmation)
      const wasApprovalFlow =
        matchResult.feedbackId &&
        matchResult.confidence >= APPROVAL_THRESHOLD &&
        matchResult.confidence < AUTO_MATCH_THRESHOLD;
      const wasHighConfidenceAutoAdd =
        matchResult.feedbackId &&
        matchResult.confidence >= AUTO_MATCH_THRESHOLD;

      if (slackUserId && !wasApprovalFlow && !wasHighConfidenceAutoAdd) {
        const baseUrl = getBaseUrl();
        const feedbackUrl = feedbackMetadata?.slug
          ? `${baseUrl}/requests/${feedbackMetadata.slug}`
          : `${baseUrl}/requests/${feedbackId}`;

        const matched =
          !!matchResult.feedbackId &&
          matchResult.confidence >= AUTO_MATCH_THRESHOLD;

        const message = await generateDmMessage({
          matched,
          feedbackUrl,
          feedbackTitle: feedbackMetadata?.title,
        });

        await sendSlackDm({ slackUserId, message });
      }
    } catch (error) {
      // Don't fail the workflow if DM fails
      console.error("Failed to send Slack DM:", error);
    }

    return {
      status: "success",
      feedbackId,
      matched:
        !!matchResult.feedbackId &&
        matchResult.confidence >= AUTO_MATCH_THRESHOLD,
      confidence: matchResult.confidence,
    };
  } catch (error) {
    // If workflow fails, leave the entry in Redis for retry
    // Log the error for debugging
    console.error("Failed to process customer entry:", error);
    throw error;
  }
}
