import { dmMessageAgent } from "@feedback/ai/slack";

export async function generateApprovalFollowupMessage({
  feedbackUrl,
  feedbackTitle,
}: {
  feedbackUrl: string;
  feedbackTitle?: string;
}): Promise<string> {
  "use step";

  const result = await dmMessageAgent.generate({
    prompt: `Approval Follow-up Result
${feedbackTitle ? `Feature request title: "${feedbackTitle}"` : ""}
Feature request URL: ${feedbackUrl}

The user approved adding their feedback to an existing feature request. Their feedback has been successfully added.

Generate a friendly, casual follow-up message that:
- Confirms that their feedback was added (e.g., "Hey, we've added it to this feature request.")
- Is conversational and friendly
- Encourages them to view the feature request
- Includes the feature request link in Slack markdown format: <${feedbackUrl}|View feature request>

Keep it concise and natural.`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return `✅ Added your feedback to ${feedbackTitle ? `"${feedbackTitle}"` : "this feature request"}!

<${feedbackUrl}|View feature request>`;
  }

  return message;
}
