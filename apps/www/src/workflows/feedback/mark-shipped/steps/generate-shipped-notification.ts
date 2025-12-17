import { agent } from "@feedback/ai/agents";
import { appUrl } from "@feedback/config/url";

export async function generateShippedNotification(
  requestTitle: string,
  requestSlug: string,
): Promise<string> {
  "use step";

  const requestUrl = `${appUrl}/requests/${requestSlug}`;

  const result = await agent.slack.generate({
    mode: "compose",
    composeType: "shipped_notification",
    composeContext: { requestUrl, requestTitle },
  });

  const output = result.output;
  if (output.type !== "compose") {
    throw new Error(`Expected compose output, got ${output.type}`);
  }

  return output.message?.trim() || "";
}
