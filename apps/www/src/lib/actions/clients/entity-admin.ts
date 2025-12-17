import { authActionClient } from "@/lib/actions/clients/auth";
import { db } from "@feedback/db";

/**
 * Action client for operations that require the user to be the creator/owner of an entity or an admin.
 * Extends authActionClient with creator permission checks.
 */
export const entityAdminActionClient = authActionClient.use(
  async ({ ctx, clientInput, next }) => {
    const { user } = ctx;

    // Check if this is an entry operation that requires creator permission
    if (
      clientInput &&
      typeof clientInput === "object" &&
      "entryId" in clientInput
    ) {
      const entryId = clientInput.entryId as string;

      // Fetch the entry to check creator
      const entry = await db.query.entries.findFirst({
        where: (entries, { eq }) => eq(entries.id, entryId),
        columns: { creator: true },
      });

      if (!entry) {
        throw new Error("Entry not found");
      }

      if (entry.creator !== user.id && !user.isAdmin) {
        throw new Error(
          "You don't have permission to perform this action on this entry",
        );
      }
    }

    // Check if this is a feedback operation that requires creator permission
    if (
      clientInput &&
      typeof clientInput === "object" &&
      "feedbackId" in clientInput
    ) {
      const feedbackId = clientInput.feedbackId as string;

      // Fetch the feedback to check creator
      const feedback = await db.query.feedback.findFirst({
        where: (feedback, { eq }) => eq(feedback.id, feedbackId),
        columns: { creator: true },
      });

      if (!feedback) {
        throw new Error("Feedback not found");
      }

      if (feedback.creator !== user.id && !user.isAdmin) {
        throw new Error(
          "You don't have permission to perform this action on this feedback",
        );
      }
    }

    // Pass through the existing context unchanged
    return next();
  },
);
