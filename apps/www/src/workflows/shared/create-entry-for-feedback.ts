import { start } from "workflow/api";

import { db } from "@feedback/db";
import { entries } from "@feedback/db/schema";
import { newEntryWorkflow } from "../entry/new-entry";

export async function createEntryForFeedback({
  feedbackId,
  userId,
  severity,
  accountId,
  opportunityId,
  customerPain,
  links,
  metadata,
}: {
  feedbackId: string;
  userId: string;
  severity: "low" | "medium" | "high";
  accountId: string;
  opportunityId: string;
  customerPain: string;
  links: string[];
  metadata?: Record<string, unknown>;
}) {
  "use step";

  const [newEntry] = await db
    .insert(entries)
    .values({
      feedbackId,
      accountId,
      opportunityId: opportunityId || null,
      severity,
      description: customerPain,
      creator: userId,
      externalLinks: links,
      creationSource: "agent",
      metadata: metadata || null,
    })
    .returning()
    .then((rows) => rows);

  if (!newEntry) {
    throw new Error("Failed to create entry");
  }

  // Auto-follow feedback – uncomment this when we properly get the user id from Slack name
  // await followFeedback(feedbackId, userId);

  // Get feedback item for workflow
  const feedbackItem = await db.query.feedback.findFirst({
    where: (feedback, { eq }) => eq(feedback.id, feedbackId),
  });

  // Start entry workflow
  await start(newEntryWorkflow, [
    {
      entryId: newEntry.id,
      feedbackId,
      feedbackSlug: feedbackItem?.slug || null,
      creatorId: userId,
      accountId,
      severity,
    },
  ]);
}
