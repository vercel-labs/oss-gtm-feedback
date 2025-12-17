import { SERVER_ENV } from "@/lib/env.server";

export async function postSlackMessage({
  channel,
  thread_ts,
  text,
  blocks,
}: {
  channel: string;
  thread_ts?: string | null;
  text?: string;
  blocks?: unknown[];
}) {
  "use step";

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel,
      thread_ts: thread_ts || undefined,
      text,
      blocks,
      mrkdwn: true,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send Slack message: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }

  return data;
}
