import { agent } from "@feedback/ai/agents";

export async function generateRequestProposal({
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

  const result = await agent.request.generate({
    mode: "create",
    customerPain,
    productAreas,
  });

  const output = result.output;
  if (output.type !== "create") {
    throw new Error(`Expected create output, got ${output.type}`);
  }

  return {
    title: output.title,
    description: output.description,
    areaIds: output.areaIds,
  };
}
