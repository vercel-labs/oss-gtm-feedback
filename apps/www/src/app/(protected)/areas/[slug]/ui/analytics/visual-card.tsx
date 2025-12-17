import type { InsightVisual } from "@/lib/area-insights/schema";

import { DealbreakersMetric } from "./dealbreakers-metric";
import { SegmentBreakdown } from "./segment-breakdown";
import { SeverityDistribution } from "./severity-distribution";
import { StatusMetric } from "./status-metric";
import { ThemesList } from "./themes-list";
import { TopRequestsList } from "./top-requests-list";

interface VisualCardProps {
  visual: InsightVisual;
  areaSlug: string;
}

export function VisualCard({ visual, areaSlug }: VisualCardProps) {
  switch (visual.kind) {
    case "dealbreakers-metric":
      return (
        <DealbreakersMetric {...(visual.props as any)} areaSlug={areaSlug} />
      );
    case "segment-breakdown":
      return <SegmentBreakdown {...(visual.props as any)} />;
    case "themes-list":
      return <ThemesList {...(visual.props as any)} />;
    case "status-metric":
      return <StatusMetric {...(visual.props as any)} />;
    case "severity-distribution":
      return <SeverityDistribution {...(visual.props as any)} />;
    case "top-requests-list":
      return <TopRequestsList {...(visual.props as any)} />;
    default:
      return null;
  }
}
