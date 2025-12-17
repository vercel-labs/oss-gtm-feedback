import {
  generateAndCacheAreaInsights as generateAreaInsightsUtil,
  type GenerateAreaInsightsResult,
} from "@/lib/area-insights/generate";

export type { GenerateAreaInsightsResult };

export async function generateAreaInsightsStep({
  slug,
  userId,
}: {
  slug: string;
  userId: string;
}): Promise<GenerateAreaInsightsResult> {
  "use step";

  return generateAreaInsightsUtil({ slug, userId });
}
