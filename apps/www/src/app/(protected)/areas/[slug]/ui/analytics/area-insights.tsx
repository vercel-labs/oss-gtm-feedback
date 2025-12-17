import { AreaInsightsClient } from "./area-insights-client";

interface AreaInsightsSectionProps {
  slug: string;
}

export function AreaInsightsSection({ slug }: AreaInsightsSectionProps) {
  return <AreaInsightsClient slug={slug} />;
}
