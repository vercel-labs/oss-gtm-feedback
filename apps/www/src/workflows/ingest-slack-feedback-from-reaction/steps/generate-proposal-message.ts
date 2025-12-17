import { proposalMessageAgent } from "@feedback/ai/slack";

export async function generateProposalMessage({
  summary,
}: {
  summary: string;
}): Promise<string> {
  "use step";

  const result = await proposalMessageAgent.generate({
    prompt: `Thread Summary: ${summary}

Generate a friendly message explaining that no existing feedback was found and you can create new feedback to track this. Do NOT include the title or description - those will be shown separately.`,
  });

  const message = result.output.message?.trim();

  if (!message || message.length === 0) {
    // Fallback message if AI doesn't generate one
    return "I looked through your thread but didn't find any existing feedback that matches. Here's what I'd propose creating:";
  }

  return message;
}
