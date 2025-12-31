import { agent } from "@feedback/ai/agents";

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

  const result = await agent.slack.generate({
    mode: "extract",
    messages,
  });

  const output = result.output;
  if (output.type !== "extraction") {
    throw new Error(`Expected extraction output, got ${output.type}`);
  }

  return {
    summary: output.summary || "",
    painDescription: output.painDescription,
    isCustomerSpecific: output.isCustomerSpecific,
  };
}
