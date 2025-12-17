import { SERVER_ENV } from "@/lib/env.server";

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
