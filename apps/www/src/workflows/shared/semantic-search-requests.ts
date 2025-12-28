import { halo } from "@feedback/ai/agents";

type RequestItem = {
  id: string;
  title: string;
  description: string;
  areaIds: string[];
};

export async function semanticSearchRequests(
  query: string,
  options?: {
    context?: string;
    candidates?: RequestItem[];
  },
) {
  "use step";

  const result = await halo.search.generate({
    query,
    candidates: options?.candidates,
    context: options?.context,
  });

  return {
    matches: result.output.matches.sort((a, b) => b.confidence - a.confidence),
  };
}
