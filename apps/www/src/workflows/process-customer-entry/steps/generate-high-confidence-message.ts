import { dmMessageAgent } from "@feedback/ai/slack";

export async function generateHighConfidenceMessage({
  feedbackUrl,
  feedbackTitle,
}: {
  feedbackUrl: string;
  feedbackTitle?: string;
}): Promise<string> {
  "use step";

  const result = await dmMessageAgent.generate({
    prompt: `High Confidence Auto-Match Result
${feedbackTitle ? `Feature request title: "${feedbackTitle}"` : ""}
Feature request URL: ${feedbackUrl}

The system found an existing feature request that matches the user's customer pain with high confidence (>= 0.9), and automatically added their feedback to it.

Generate a friendly, celebratory message that:
- Celebrates that we were able to find this feature request
- Mentions that their feedback was automatically added
- Is casual and friendly (e.g., "Hey, we were able to find this feature request. Cool!")
- Encourages them to view the feature request
- Includes the feature request link in Slack markdown format: <${feedbackUrl}|View feature request>

Keep it concise and natural.`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return `✅ Great news! We found a matching feature request${feedbackTitle ? `: "${feedbackTitle}"` : ""} and added your feedback to it.

<${feedbackUrl}|View feature request>`;
  }

  return message;
}
