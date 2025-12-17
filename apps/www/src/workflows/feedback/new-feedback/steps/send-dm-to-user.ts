import { SERVER_ENV } from "@/lib/env.server";
import { appUrl } from "@feedback/config/url";

export async function sendDmToUser(
  slackUserId: string,
  requestTitle: string,
  requestSlug: string,
): Promise<void> {
  "use step";

  const baseUrl = appUrl;
  const requestUrl = `${baseUrl}/requests/${requestSlug}`;

  const message = `Hi! 👋

You created a feature request "${requestTitle}" but haven't added any customer feedback yet. 

To make this feature request actionable, please add at least one customer feedback with details about which customers are experiencing this pain.

<${requestUrl}|View feature request>`;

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
