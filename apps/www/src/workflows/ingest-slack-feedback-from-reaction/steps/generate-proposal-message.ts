import { agent } from "@feedback/ai/agents";

export async function generateProposalMessage({
  summary,
}: {
  summary: string;
}): Promise<string> {
  "use step";

  const result = await agent.slack.generate({
    mode: "compose",
    composeType: "proposal",
    composeContext: { summary },
  });

  const output = result.output;
  if (output.type !== "compose") {
    throw new Error(`Expected compose output, got ${output.type}`);
  }

  return output.message?.trim() || "";
}
