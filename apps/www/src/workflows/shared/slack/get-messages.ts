import { SERVER_ENV } from "@/lib/env.server";

type SlackMessage = {
  text?: string;
  user?: string;
  ts: string;
  thread_ts?: string;
  type: string;
};

async function fetchSlackAPI(
  url: string,
): Promise<{ ok: boolean; messages?: SlackMessage[]; error?: string }> {
  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${SERVER_ENV.SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json",
    },
  });

  if (!response.ok) {
    return { ok: false, error: response.statusText };
  }

  const data = await response.json();
  if (!data.ok) {
    return { ok: false, error: data.error };
  }

  return { ok: true, messages: data.messages || [] };
}

export async function getSlackMessages({
  channel,
  message_ts,
  thread_ts,
}: {
  channel: string;
  message_ts: string;
  thread_ts?: string | null;
}): Promise<SlackMessage[]> {
  "use step";

  try {
    if (thread_ts) {
      const result = await fetchSlackAPI(
        `https://slack.com/api/conversations.replies?channel=${channel}&ts=${thread_ts}`,
      );
      return result.messages || [];
    }

    const result = await fetchSlackAPI(
      `https://slack.com/api/conversations.history?channel=${channel}&latest=${message_ts}&limit=1&inclusive=true`,
    );

    if (result.messages) {
      const message = result.messages.find((msg) => msg.ts === message_ts);

      if (message?.thread_ts) {
        const threadResult = await fetchSlackAPI(
          `https://slack.com/api/conversations.replies?channel=${channel}&ts=${message.thread_ts}`,
        );
        return threadResult.messages || [];
      }

      if (message) {
        return [message];
      }
    }

    const messageTsNum = parseFloat(message_ts);
    const searchWindow = 30 * 24 * 60 * 60;
    const oldest = messageTsNum - searchWindow;
    const latest = messageTsNum + searchWindow;

    const historyResult = await fetchSlackAPI(
      `https://slack.com/api/conversations.history?channel=${channel}&oldest=${oldest}&latest=${latest}&limit=200`,
    );

    if (historyResult.messages) {
      const rootMessages = historyResult.messages.filter(
        (msg) => !msg.thread_ts,
      );

      rootMessages.sort((a, b) => {
        const aDiff = Math.abs(parseFloat(a.ts) - messageTsNum);
        const bDiff = Math.abs(parseFloat(b.ts) - messageTsNum);
        return aDiff - bDiff;
      });

      for (const msg of rootMessages.slice(0, 20)) {
        const threadResult = await fetchSlackAPI(
          `https://slack.com/api/conversations.replies?channel=${channel}&ts=${msg.ts}`,
        );

        if (threadResult.ok && threadResult.messages) {
          const foundMessage = threadResult.messages.find(
            (m) => m.ts === message_ts,
          );
          if (foundMessage) {
            return threadResult.messages;
          }
        }
      }
    }

    return [];
  } catch (error) {
    console.error("Error fetching Slack messages:", error);
    return [];
  }
}
