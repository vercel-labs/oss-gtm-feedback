import { requestCreatedMessageAgent } from "@feedback/ai/slack";

export async function generateCreatedMessage({
  requestUrl,
  requestTitle,
}: {
  requestUrl: string;
  requestTitle: string;
}): Promise<string> {
  "use step";

  const result = await requestCreatedMessageAgent.generate({
    prompt: `Feature Request Title: ${requestTitle}
Feature Request URL: ${requestUrl}

Generate a friendly message celebrating that the feature request was created, including the feature request link in format: <${requestUrl}|${requestTitle}>`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return `✅ Feature request created: <${requestUrl}|${requestTitle}>`;
  }

  return message;
}
