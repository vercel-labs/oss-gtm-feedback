import { SERVER_ENV } from "@/lib/env.server";
import { getBaseUrl } from "@/lib/get-base-url";

export async function sendDmToUser(
  slackUserId: string,
  feedbackTitle: string,
  feedbackSlug: string | null,
  feedbackId: string,
): Promise<void> {
  "use step";

  const baseUrl = getBaseUrl();
  const feedbackUrl = feedbackSlug
    ? `${baseUrl}/requests/${feedbackSlug}`
    : `${baseUrl}/requests/${feedbackId}`;

  const message = `Hi! 👋

You created a feedback request "${feedbackTitle}" but haven't added any customer entries yet. 

To make this feedback request actionable, please add at least one customer entry with details about which customers are experiencing this pain.

<${feedbackUrl}|View feedback request>`;

  const response = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      channel: slackUserId,
      text: message,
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
}
