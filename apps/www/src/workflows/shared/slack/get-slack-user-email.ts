import { SERVER_ENV } from "@/lib/env.server";

export async function getSlackUserEmail(
  slackId: string,
): Promise<string | null> {
  "use step";

  try {
    const response = await fetch(
      `https://slack.com/api/users.info?user=${slackId}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (!response.ok) {
      console.error(`Failed to fetch Slack user info: ${response.statusText}`);
      return null;
    }

    const data = await response.json();

    if (!data.ok) {
      console.error(`Slack API error: ${data.error}`);
      return null;
    }

    return data.user?.profile?.email || null;
  } catch (error) {
    console.error("Error fetching Slack user email:", error);
    return null;
  }
}
