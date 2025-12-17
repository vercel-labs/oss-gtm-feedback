import { shippedEphemeralAgent } from "@feedback/ai/slack";

export async function generateEphemeralMessage(
  feedbackTitle: string,
): Promise<string> {
  "use step";

  const aiResult = await shippedEphemeralAgent.generate({
    prompt: `Feature request title: "${feedbackTitle}"

Generate a brief confirmation message for the person who just marked this as shipped.`,
  });

  return aiResult.output.message;
}
