import { threadSummarizationAgent } from "@feedback/ai/slack";

type SlackMessage = {
  text?: string;
  user?: string;
  ts: string;
  thread_ts?: string;
  type: string;
};

export async function summarizeMessages(messages: SlackMessage[]): Promise<{
  summary: string;
  painDescription: string;
  isCustomerSpecific: boolean;
}> {
  "use step";

  if (messages.length === 0) {
    throw new Error("No messages to summarize");
  }

  // Format messages for the agent
  const formattedMessages = messages
    .map((msg, idx) => {
      const text = msg.text || "";
      const user = msg.user ? `<@${msg.user}>` : "Unknown";
      return `Message ${idx + 1} (${user}): ${text}`;
    })
    .join("\n\n");

  const result = await threadSummarizationAgent.generate({
    prompt: `Slack Messages:
${formattedMessages}`,
  });

  return result.output;
}
