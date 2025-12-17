import { feedbackCreatedMessageAgent } from "@feedback/ai/slack";

export async function generateCreatedMessage({
  feedbackUrl,
  feedbackTitle,
}: {
  feedbackUrl: string;
  feedbackTitle: string;
}): Promise<string> {
  "use step";

  const result = await feedbackCreatedMessageAgent.generate({
    prompt: `Feature Request Title: ${feedbackTitle}
Feature Request URL: ${feedbackUrl}

Generate a friendly message celebrating that the feature request was created, including the feature request link in format: <${feedbackUrl}|${feedbackTitle}>`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return `✅ Feature request created: <${feedbackUrl}|${feedbackTitle}>`;
  }

  return message;
}
