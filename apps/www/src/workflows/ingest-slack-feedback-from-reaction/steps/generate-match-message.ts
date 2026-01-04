import { agent } from "@feedback/ai/agents";

export async function generateMatchMessage({
  requestUrl,
  requestTitle,
  summary,
}: {
  requestUrl: string;
  requestTitle: string;
  summary: string;
}): Promise<string> {
  "use step";

  const result = await agent.slack.generate({
    mode: "compose",
    composeType: "match_notification",
    composeContext: { requestUrl, requestTitle, summary },
  });

  const output = result.output;
  if (output.type !== "compose") {
    throw new Error(`Expected compose output, got ${output.type}`);
  }

  return output.message?.trim() || "";
}
