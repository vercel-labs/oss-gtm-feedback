import { start } from "workflow/api";

import { db } from "@feedback/db";
import { feedback } from "@feedback/db/schema";
import { newFeedbackWorkflow } from "../entry/new-entry";

export async function createFeedbackForRequest({
  requestId,
  userId,
  severity,
  accountId,
  opportunityId,
  customerPain,
  links,
  metadata,
}: {
  requestId: string;
  userId: string;
  severity: "low" | "medium" | "high";
  accountId: string;
  opportunityId: string;
  customerPain: string;
  links: string[];
  metadata?: Record<string, unknown>;
}) {
  "use step";

  const [newFeedback] = await db
    .insert(feedback)
    .values({
      requestId,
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

  if (!newFeedback) {
    throw new Error("Failed to create feedback");
  }

  // Auto-follow request – uncomment this when we properly get the user id from Slack name
  // await followRequest(requestId, userId);

  // Get request for workflow
  const request = await db.query.requests.findFirst({
    where: (requests, { eq }) => eq(requests.id, requestId),
  });

  if (!request) {
    throw new Error(`Request not found: ${requestId}`);
  }

  // Start feedback workflow (for new customer feedback)
  await start(newFeedbackWorkflow, [
    {
      feedbackId: newFeedback.id,
      requestId,
      requestSlug: request.slug,
      creatorId: userId,
      accountId,
      severity,
    },
  ]);
}
