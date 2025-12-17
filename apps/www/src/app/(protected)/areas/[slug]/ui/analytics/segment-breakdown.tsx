import type { SegmentBreakdownProps } from "@/lib/area-insights/schema";
import { formatARR } from "@/lib/format";

export function SegmentBreakdown({ segments }: SegmentBreakdownProps) {
  if (segments.length === 0) return null;

  const topSegments = segments.slice(0, 5);
  const maxArr = Math.max(...topSegments.map((s) => s.arr || 0), 1);

  return (
    <div className="rounded-lg border bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Segments
        </span>
        <span className="text-[11px] text-muted-foreground">by ARR impact</span>
      </div>

      {/* Segments list */}
      <div className="divide-y">
        {topSegments.map((segment, index) => {
          const percentage = Math.round((segment.arr / maxArr) * 100);
          return (
            <div key={segment.name} className="group relative px-4 py-2.5">
              {/* Background bar */}
              <div
                className="absolute inset-y-0 left-0 bg-muted/80"
                style={{ width: `${percentage}%` }}
              />

              {/* Content */}
              <div className="relative flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {index + 1}.
                  </span>
                  <span className="text-sm">{segment.name}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{segment.highSeverityCount} high-sev</span>
                  <span className="font-medium text-foreground">
                    {formatARR(segment.arr).replace(" ARR", "")}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
