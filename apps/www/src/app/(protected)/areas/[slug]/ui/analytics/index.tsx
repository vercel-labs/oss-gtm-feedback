import { Suspense } from "react";

import { AreaInsightsSection } from "./area-insights";
import { AreaInsightsSkeleton, TrendCardsSkeleton } from "./skeletons";
import { TrendCards } from "./trend-cards";

export default function ProductAreaAnalytics({
  areaId,
  slug,
}: {
  areaId: string;
  slug: string;
}) {
  return (
    <div className="space-y-6">
      {/* Trend Cards - Always visible */}
      <Suspense fallback={<TrendCardsSkeleton />}>
        <TrendCards areaId={areaId} />
      </Suspense>
      {/* AI Insights - Always visible */}
      <Suspense fallback={<AreaInsightsSkeleton />}>
        <AreaInsightsSection slug={slug} />
      </Suspense>
    </div>
  );
}
