import { SERVER_ENV } from "@/lib/env.server";

export async function sendSlackDm({
  slackUserId,
  message,
  threadTs,
}: {
  slackUserId: string;
  message: string;
  threadTs?: string;
}): Promise<void> {
  "use step";

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      mrkdwn: true,
      text: message,
      channel: slackUserId,
      thread_ts: threadTs || undefined,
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
}
