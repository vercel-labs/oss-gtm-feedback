import type { SeverityDistributionProps } from "@/lib/area-insights/schema";
import { formatARR } from "@/lib/format";

export function SeverityDistribution({
  high,
  medium,
  low,
  highArr,
  mediumArr,
  lowArr,
}: SeverityDistributionProps) {
  const total = high + medium + low;
  if (total === 0) return null;

  const highPct = (high / total) * 100;
  const mediumPct = (medium / total) * 100;
  const lowPct = (low / total) * 100;

  return (
    <div className="space-y-2 rounded-md border bg-background p-3">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Severity Distribution
      </span>
      <div className="h-1.5 overflow-hidden rounded-full bg-muted">
        <div
          className="inline-block h-full bg-red-500 dark:bg-red-600"
          style={{ width: `${highPct}%` }}
        />
        <div
          className="inline-block h-full bg-amber-400 dark:bg-amber-500"
          style={{ width: `${mediumPct}%` }}
        />
        <div
          className="inline-block h-full bg-green-500 dark:bg-green-600"
          style={{ width: `${lowPct}%` }}
        />
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] text-muted-foreground">
        <span>
          High: {high} ({formatARR(highArr).replace(" ARR", "")})
        </span>
        <span>
          Medium: {medium} ({formatARR(mediumArr).replace(" ARR", "")})
        </span>
        <span>
          Low: {low} ({formatARR(lowArr).replace(" ARR", "")})
        </span>
      </div>
    </div>
  );
}
