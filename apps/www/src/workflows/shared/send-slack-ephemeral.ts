import { SERVER_ENV } from "@/lib/env.server";

export async function sendSlackEphemeral({
  channel,
  user,
  text,
  thread_ts,
}: {
  channel: string;
  user: string;
  text: string;
  thread_ts?: string | null;
}): Promise<void> {
  "use step";

  const response = await fetch("https://slack.com/api/chat.postEphemeral", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel,
      user,
      text,
      thread_ts: thread_ts || undefined,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Failed to send Slack ephemeral message: ${errorText}`);
  }

  const data = await response.json();

  if (!data.ok) {
    throw new Error(`Slack API error: ${data.error}`);
  }
}
