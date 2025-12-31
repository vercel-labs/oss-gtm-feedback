import { redis } from "@feedback/redis";
import { db } from "@feedback/db";
import { requests } from "@feedback/db/schema";
import { agent } from "@feedback/ai/agents";
import { SERVER_ENV } from "@/lib/env.server";
import { storeRequestEmbeddingStep } from "../shared/store-request-embedding";

const SYSTEM_USER_ID = SERVER_ENV.SYSTEM_USER_ID;

export async function deleteUnprocessedFeedbackStep(
  feedbackId: string,
): Promise<boolean> {
  "use step";

  try {
    await redis.del(`unprocessed-feedback:${feedbackId}`);
    return true;
  } catch (error) {
    console.error(
      `Failed to delete unprocessed feedback ${feedbackId}:`,
      error,
    );
    return false;
  }
}

export async function searchRequestsStep(customerPain: string) {
  "use step";

  const result = await agent.search.generate({ query: customerPain });
  return { matches: result.output.matches };
}

export async function generateRequestFromPainStep(
  customerPain: string,
  productAreas: Array<{ id: string; name: string }>,
) {
  "use step";

  const result = await agent.request.generate({
    mode: "create",
    customerPain,
    productAreas,
  });

  if (result.output.type !== "create") {
    throw new Error("Expected create output from feedback agent");
  }

  return result.output;
}

export async function createRequestStep({
  customerPain,
  productAreas,
  metadata,
}: {
  customerPain: string;
  productAreas: Array<{ id: string; name: string }>;
  metadata?: Record<string, unknown>;
}) {
  "use step";

  const generated = await agent.request.generate({
    mode: "create",
    customerPain,
    productAreas,
  });

  if (generated.output.type !== "create") {
    throw new Error("Expected create output from feedback agent");
  }

  const { title, description, areaIds } = generated.output;

  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  const [newRequest] = await db
    .insert(requests)
    .values({
      title,
      description,
      creator: SYSTEM_USER_ID,
      slug,
      areaIds,
      metadata: metadata || null,
    })
    .returning();

  if (!newRequest) {
    throw new Error("Failed to create request");
  }

  await storeRequestEmbeddingStep(
    newRequest.id,
    newRequest.title,
    newRequest.description,
    newRequest.areaIds,
  );

  return newRequest;
}

export async function generateSlackMessageStep(
  composeType: "dm_notification" | "high_confidence_match" | "approval_request",
  context: {
    requestUrl?: string;
    requestTitle?: string;
    matched?: boolean;
    customerPain?: string;
  },
): Promise<string> {
  "use step";

  const result = await agent.slack.generate({
    mode: "compose",
    composeType,
    composeContext: context,
  });

  if (result.output.type !== "compose") {
    throw new Error("Expected compose output from slack agent");
  }

  return result.output.message;
}

export async function sendFeedbackMatchApprovalDm({
  slackUserId,
  message,
  token,
}: {
  slackUserId: string;
  message: string;
  token: string;
}): Promise<string> {
  "use step";

  const approvalBlocks = [
    {
      type: "section",
      text: {
        type: "mrkdwn",
        text: message,
      },
    },
    {
      type: "actions",
      elements: [
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Add to Existing Request",
            emoji: true,
          },
          style: "primary",
          action_id: "feedback_match_approval_approve",
          value: `${token}:approve`,
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Create New Request",
            emoji: true,
          },
          action_id: "feedback_match_approval_decline",
          value: `${token}:decline`,
        },
      ],
    },
  ];

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel: slackUserId,
      text: message,
      blocks: approvalBlocks,
      mrkdwn: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send Slack DM: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }

  return data.ts;
}

export async function updateSlackMessage({
  channel,
  ts,
  text,
  originalText,
}: {
  channel: string;
  ts: string;
  text: string;
  originalText: string;
}): Promise<void> {
  "use step";

  const response = await fetch("https://slack.com/api/chat.update", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel,
      ts,
      text,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: `${originalText}\n\n${text}`,
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to update Slack message: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }
}
