import { feedbackCreatorAgent } from "@feedback/ai/slack";

export async function generateFeedbackProposal({
  customerPain,
  productAreas,
}: {
  customerPain: string;
  productAreas: Array<{ id: string; name: string }>;
}): Promise<{
  title: string;
  description: string;
  areaIds: string[];
}> {
  "use step";

  const result = await feedbackCreatorAgent.generate({
    prompt: `Customer Pain: ${customerPain}

Available Product Areas:
${productAreas.map((area) => `- ID: ${area.id}\n  Name: ${area.name}`).join("\n\n")}`,
  });

  return result.output;
}
