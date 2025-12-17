import { dmMessageAgent } from "@feedback/ai/slack";

export async function generateDmMessage({
  feedbackUrl,
  feedbackTitle,
  matched,
}: {
  feedbackUrl: string;
  feedbackTitle?: string;
  matched: boolean;
}): Promise<string> {
  "use step";

  const matchContext = matched
    ? "matched your feedback to an existing feature request"
    : "created a new feature request";

  const result = await dmMessageAgent.generate({
    prompt: `Feedback Processing Result: ${matchContext}
${feedbackTitle ? `Feature request title: "${feedbackTitle}"` : ""}
Feature request URL: ${feedbackUrl}

${
  matched
    ? "The user's feedback was matched to an existing feature request AND their feedback was added to it. Generate a friendly message celebrating the match, mentioning that their feedback was added, and encouraging them to view the feature request."
    : "A new feature request was created from the user's submission AND their feedback was added to it. Generate a friendly message celebrating that a new feature request was created to track this and that their feedback was added."
}

IMPORTANT: Always mention that their feedback was added/created!

Include the feature request link in Slack markdown format: <${feedbackUrl}|View feature request>`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return `✅ Great news! I've ${matchContext}${feedbackTitle ? `: "${feedbackTitle}"` : ""}.

<${feedbackUrl}|View feature request>`;
  }

  return message;
}
