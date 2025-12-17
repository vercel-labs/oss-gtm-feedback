import { matchMessageAgent } from "@feedback/ai/slack";

export async function generateEntryMatchApprovalMessage({
  feedbackUrl,
  feedbackTitle,
  customerPain,
}: {
  feedbackUrl: string;
  feedbackTitle: string;
  customerPain: string;
}): Promise<string> {
  "use step";

  const result = await matchMessageAgent.generate({
    prompt: `Customer Pain: ${customerPain}

Feature Request Title: ${feedbackTitle}
Feature Request URL: ${feedbackUrl}

Generate a friendly, action-oriented message asking if the user wants to add their feedback to this existing feature request. Include the feature request title as a clickable link in format: <${feedbackUrl}|${feedbackTitle}>

The message should:
- Be direct and action-oriented (focus on the action: "add your feedback to this feature request")
- NOT reiterate that you "found a match" - assume they already know this is a potential match
- Ask clearly: "Would you like to add your feedback to this existing feature request?"
- Be conversational and friendly
- Include the feature request title as a clickable link (not "View feature request" or "check it out here")
- Be concise (1-2 sentences max)`,
  });

  return result.output.message;
}
