import { agent } from "@feedback/ai/agents";

export async function generateEphemeralMessage(
  requestTitle: string,
): Promise<string> {
  "use step";

  const result = await agent.slack.generate({
    mode: "compose",
    composeType: "shipped_ephemeral",
    composeContext: { requestTitle },
  });

  const output = result.output;
  if (output.type !== "compose") {
    throw new Error(`Expected compose output, got ${output.type}`);
  }

  return output.message?.trim() || "";
}
