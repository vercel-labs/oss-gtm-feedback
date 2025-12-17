import { matchMessageAgent } from "@feedback/ai/slack";

export async function generateMatchMessage({
  feedbackUrl,
  feedbackTitle,
  summary,
}: {
  feedbackUrl: string;
  feedbackTitle: string;
  summary: string;
}): Promise<string> {
  "use step";

  const result = await matchMessageAgent.generate({
    prompt: `Thread Summary: ${summary}

Feature Request Title: ${feedbackTitle}
Feature Request URL: ${feedbackUrl}

Generate a natural message about this matched feature request. Include the link as: <${feedbackUrl}|${feedbackTitle}>`,
  });

  return result.output.message;
}
