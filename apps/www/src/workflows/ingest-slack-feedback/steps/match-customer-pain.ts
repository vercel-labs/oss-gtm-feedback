import { feedbackMatchingAgent } from "@feedback/ai/slack";

export async function matchCustomerPainToFeedback(
  customerPain: string,
  feedbackItems: Array<{ id: string; title: string; description: string }>,
) {
  "use step";

  const result = await feedbackMatchingAgent.generate({
    prompt: `Customer Pain Description:
${customerPain}

Available Feedback Items:
${feedbackItems.map((item) => `- ID: ${item.id}\n  Title: ${item.title}\n  Description: ${item.description}`).join("\n\n")}`,
  });

  return result.output;
}
