import { createHook } from "workflow";
import { getAllRequests } from "../shared/get-all-requests";
import { semanticSearchRequests } from "../shared/semantic-search-requests";
import { createFeedbackForRequest } from "../shared/create-feedback-for-request";
import { createNewRequestFromCustomerPain } from "../shared/create-new-request";
import { getAllProductAreas } from "../shared/get-all-product-areas";
import { trackEvent } from "../shared/track-event";
import { followRequestStep } from "../shared/follow-request";
import { sendSlackDm } from "../shared/send-slack-dm";
import { getRequestMetadata } from "../shared/get-request-metadata";
import { getCreatorEmail } from "../shared/get-creator-email";
import { getSlackUserIdByEmail } from "../shared/slack/get-slack-user-id";
import { appUrl } from "@feedback/config/url";
import { deleteUnprocessedEntryStep } from "./steps";
import { generateDmMessage } from "./steps/generate-dm-message";
import { generateEntryMatchApprovalMessage } from "./steps/generate-entry-match-approval-message";
import { sendEntryMatchApprovalDm } from "./steps/send-entry-match-approval-dm";
import { getRequestSlug } from "../ingest-slack-feedback-from-reaction/steps/get-request-slug";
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
  feedbackId?: string; // Optional ID for unprocessed feedback in Redis
};

/**
 * Gets the Slack user ID based on the feedback source.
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
      return await getSlackUserIdByEmail(userEmail);
    }
  }

  return null;
}

export async function processCustomerFeedback(args: Args) {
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
    feedbackId,
  } = args;

  try {
    // Step 1: Get all requests
    const allRequests = await getAllRequests();

    // Step 2: Use semantic search (embeddings + AI) to match customer pain to existing requests
    const searchResult = await semanticSearchRequests(
      customerPain,
      allRequests,
    );

    console.log({ searchResult });

    const AUTO_MATCH_THRESHOLD = 0.9;
    const APPROVAL_THRESHOLD = 0.8;
    let requestId: string;

    // Get top match from results (maintains existing behavior of single match)
    const topMatch = searchResult.matches[0];
    const matchResult = topMatch
      ? {
          requestId: topMatch.requestId,
          confidence: topMatch.confidence,
          reason: topMatch.reason,
          title: topMatch.title,
        }
      : {
          confidence: 0,
          requestId: null,
          title: undefined,
          reason: undefined,
        };

    // Step 3: Handle three confidence tiers
    if (
      matchResult.requestId &&
      matchResult.confidence >= AUTO_MATCH_THRESHOLD
    ) {
      // Step 3a: Auto-add feedback (high confidence >= 0.9)
      requestId = matchResult.requestId;
      await createFeedbackForRequest({
        requestId,
        userId,
        severity,
        accountId,
        opportunityId,
        customerPain,
        links,
        metadata: {
          confidence: matchResult.confidence,
          reason: matchResult.reason,
          matchType: "existing_request",
        },
      });

      await followRequestStep(requestId, userId);

      // Send AI-generated confirmation DM for high confidence auto-add
      try {
        const slackUserId = await getSlackUserId({
          source,
          submittedBy,
          userId,
        });

        if (slackUserId) {
          const requestMetadata = await getRequestMetadata(requestId);
          const baseUrl = appUrl;
          const requestUrl = requestMetadata?.slug
            ? `${baseUrl}/requests/${requestMetadata.slug}`
            : `${baseUrl}/requests/${requestId}`;

          // AI-generated message for high confidence auto-add
          const message = await generateHighConfidenceMessage({
            requestUrl,
            requestTitle: requestMetadata?.title,
          });

          await sendSlackDm({ slackUserId, message });
        }
      } catch (error) {
        console.error("Failed to send confirmation DM:", error);
      }
    } else if (
      matchResult.requestId &&
      matchResult.confidence >= APPROVAL_THRESHOLD
    ) {
      // Step 3b: Require approval (medium confidence 0.8-0.9)
      // Get Slack user ID for sending approval DM
      const slackUserId = await getSlackUserId({ source, submittedBy, userId });

      // Only proceed with approval flow if we have a Slack user ID
      if (slackUserId && matchResult.requestId) {
        // Get request slug for URL
        const slug = await getRequestSlug(matchResult.requestId);
        const baseUrl = appUrl;
        const requestUrl = slug
          ? `${baseUrl}/requests/${slug}`
          : `${baseUrl}/requests/${matchResult.requestId}`;

        // Generate approval message
        const approvalMessage = await generateEntryMatchApprovalMessage({
          requestUrl,
          requestTitle: matchResult.title || "Request",
          customerPain,
        });

        // Create hook for approval
        const token = `feedback_match_approval:${userId}:${Date.now()}`;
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

        if (approval.approved && matchResult.requestId) {
          // User approved - add feedback to matched request
          requestId = matchResult.requestId;
          await createFeedbackForRequest({
            requestId,
            userId,
            severity,
            accountId,
            opportunityId,
            customerPain,
            links,
            metadata: {
              confidence: matchResult.confidence,
              reason: matchResult.reason,
              matchType: "existing_request",
              approved: true,
            },
          });

          await followRequestStep(requestId, userId);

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
          // User declined - create new request
          const productAreas = await getAllProductAreas();
          const newRequest = await createNewRequestFromCustomerPain({
            customerPain,
            productAreas,
            metadata: {
              matchConfidence: matchResult.confidence,
              matchReason: matchResult.reason,
              matchType: "new_request",
              declinedMatch: true,
              ...(matchResult.requestId
                ? { declinedMatchRequestId: matchResult.requestId }
                : {}),
            },
          });

          requestId = newRequest.id;

          await createFeedbackForRequest({
            requestId,
            userId,
            severity,
            accountId,
            opportunityId,
            customerPain,
            links,
            metadata: {
              matchConfidence: matchResult.confidence,
              matchReason: matchResult.reason,
              matchType: "new_request",
              declinedMatch: true,
            },
          });

          await followRequestStep(requestId, userId);

          // Update the original message to show "Created new request" instead of sending a thread reply
          if (
            approval.messageTs &&
            approval.channelId &&
            approval.originalText
          ) {
            try {
              await updateSlackMessage({
                channel: approval.channelId,
                ts: approval.messageTs,
                text: "✅ Created new request",
                originalText: approval.originalText,
              });
            } catch (error) {
              console.error("Failed to update Slack message:", error);
            }
          }
        }
      } else {
        // No Slack user ID - fall back to creating new request
        const productAreas = await getAllProductAreas();
        const newRequest = await createNewRequestFromCustomerPain({
          customerPain,
          productAreas,
          metadata: {
            matchConfidence: matchResult.confidence,
            matchReason: matchResult.reason,
            matchType: "new_request",
          },
        });

        requestId = newRequest.id;

        await createFeedbackForRequest({
          requestId,
          userId,
          severity,
          accountId,
          opportunityId,
          customerPain,
          links,
          metadata: {
            matchConfidence: matchResult.confidence,
            matchReason: matchResult.reason,
            matchType: "new_request",
          },
        });

        await followRequestStep(requestId, userId);
      }
    } else {
      // Step 3b: Create new request and add feedback
      // Get all product areas for AI to assign
      const productAreas = await getAllProductAreas();
      const newRequest = await createNewRequestFromCustomerPain({
        customerPain,
        productAreas,
        metadata: {
          matchConfidence: matchResult.confidence,
          matchReason: matchResult.reason,
          matchType: "new_request",
        },
      });

      requestId = newRequest.id;

      await createFeedbackForRequest({
        requestId,
        userId,
        severity,
        accountId,
        opportunityId,
        customerPain,
        links,
        metadata: {
          matchConfidence: matchResult.confidence,
          matchReason: matchResult.reason,
          matchType: "new_request",
        },
      });

      // Auto-follow request for both UI and Slack feedback
      // (userId is now properly resolved for Slack feedback via email lookup)
      await followRequestStep(requestId, userId);
    }

    // Step 4: Track event based on source
    const eventType =
      source === "slack"
        ? "feedback-created-from-slack"
        : "feedback-created-from-ui";

    await trackEvent({
      type: eventType,
      requestId,
      severity,
      accountId,
      opportunityId,
      ...(source === "slack" && submittedBy && submitterName
        ? { submittedBy, submitterName }
        : {}),
    });

    // Clean up unprocessed feedback from Redis on success (if feedbackId was provided)
    if (feedbackId) {
      await deleteUnprocessedEntryStep(feedbackId);
    }

    // Step 5: Send DM to Slack user (for both Slack and UI sources)
    try {
      const requestMetadata = await getRequestMetadata(requestId);

      const slackUserId = await getSlackUserId({ source, submittedBy, userId });

      // Send DM if we have a Slack user ID
      // Skip DM if this was an approval flow (already sent DM in thread) or high confidence auto-add (already sent simple confirmation)
      const wasApprovalFlow =
        matchResult.requestId &&
        matchResult.confidence >= APPROVAL_THRESHOLD &&
        matchResult.confidence < AUTO_MATCH_THRESHOLD;
      const wasHighConfidenceAutoAdd =
        matchResult.requestId && matchResult.confidence >= AUTO_MATCH_THRESHOLD;

      if (slackUserId && !wasApprovalFlow && !wasHighConfidenceAutoAdd) {
        const baseUrl = appUrl;
        const requestUrl = requestMetadata?.slug
          ? `${baseUrl}/requests/${requestMetadata.slug}`
          : `${baseUrl}/requests/${requestId}`;

        const matched =
          !!matchResult.requestId &&
          matchResult.confidence >= AUTO_MATCH_THRESHOLD;

        const message = await generateDmMessage({
          matched,
          requestUrl,
          requestTitle: requestMetadata?.title,
        });

        await sendSlackDm({ slackUserId, message });
      }
    } catch (error) {
      // Don't fail the workflow if DM fails
      console.error("Failed to send Slack DM:", error);
    }

    return {
      status: "success",
      requestId,
      matched:
        !!matchResult.requestId &&
        matchResult.confidence >= AUTO_MATCH_THRESHOLD,
      confidence: matchResult.confidence,
    };
  } catch (error) {
    // If workflow fails, leave the feedback in Redis for retry
    // Log the error for debugging
    console.error("Failed to process customer feedback:", error);
    throw error;
  }
}
