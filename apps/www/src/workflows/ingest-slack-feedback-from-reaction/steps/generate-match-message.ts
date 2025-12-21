import { matchMessageAgent } from "@feedback/ai/slack";

export async function generateMatchMessage({
  requestUrl,
  requestTitle,
  summary,
}: {
  requestUrl: string;
  requestTitle: string;
  summary: string;
}): Promise<string> {
  "use step";

  const result = await matchMessageAgent.generate({
    prompt: `Thread Summary: ${summary}

Feature Request Title: ${requestTitle}
Feature Request URL: ${requestUrl}

Generate a natural message about this matched feature request. Include the link as: <${requestUrl}|${requestTitle}>`,
  });

  return result.output.message;
}
