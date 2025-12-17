import { SERVER_ENV } from "@/lib/env.server";

export async function sendEntryMatchApprovalDm({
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
            text: "Add to Existing Feedback",
            emoji: true,
          },
          style: "primary",
          action_id: "entry_match_approval_approve",
          value: `${token}:approve`,
        },
        {
          type: "button",
          text: {
            type: "plain_text",
            text: "Create New Feedback",
            emoji: true,
          },
          action_id: "entry_match_approval_decline",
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

  // Return the message timestamp for threading
  return data.ts;
}
