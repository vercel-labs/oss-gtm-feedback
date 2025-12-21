import { authActionClient } from "@/lib/actions/clients/auth";
import { db } from "@feedback/db";

/**
 * Action client for operations that require the user to be the creator/owner of an entity or an admin.
 * Extends authActionClient with creator permission checks.
 */
export const entityAdminActionClient = authActionClient.use(
  async ({ ctx, clientInput, next }) => {
    const { user } = ctx;

    // Check if this is a feedback operation that requires creator permission
    if (
      clientInput &&
      typeof clientInput === "object" &&
      "feedbackId" in clientInput
    ) {
      const feedbackId = clientInput.feedbackId as string;

      // Fetch the feedback to check creator
      const feedbackItem = await db.query.feedback.findFirst({
        where: (feedback, { eq }) => eq(feedback.id, feedbackId),
        columns: { creator: true },
      });

      if (!feedbackItem) {
        throw new Error("Feedback not found");
      }

      if (feedbackItem.creator !== user.id && !user.isAdmin) {
        throw new Error(
          "You don't have permission to perform this action on this feedback",
        );
      }
    }

    // Check if this is a request operation that requires creator permission
    if (
      clientInput &&
      typeof clientInput === "object" &&
      "requestId" in clientInput
    ) {
      const requestId = clientInput.requestId as string;

      // Fetch the request to check creator
      const request = await db.query.requests.findFirst({
        where: (requests, { eq }) => eq(requests.id, requestId),
        columns: { creator: true },
      });

      if (!request) {
        throw new Error("Request not found");
      }

      if (request.creator !== user.id && !user.isAdmin) {
        throw new Error(
          "You don't have permission to perform this action on this request",
        );
      }
    }

    // Pass through the existing context unchanged
    return next();
  },
);
