import type { StatusMetricProps } from "@/lib/area-insights/schema";

export function StatusMetric({
  open,
  shipped,
  deprioritized,
  shipRate,
}: StatusMetricProps) {
  const total = open + shipped + deprioritized;
  const openPct = total > 0 ? (open / total) * 100 : 0;
  const shippedPct = total > 0 ? (shipped / total) * 100 : 0;
  const deprioritizedPct = total > 0 ? (deprioritized / total) * 100 : 0;

  return (
    <div className="rounded-lg border bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Execution
        </span>
        <span className="text-[11px] text-muted-foreground">{total} total</span>
      </div>

      {/* Stats */}
      <div className="px-4 py-3">
        <div className="flex items-baseline gap-4">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tabular-nums">{open}</span>
            <span className="text-xs text-muted-foreground">open</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-medium tabular-nums text-muted-foreground">
              {shipped}
            </span>
            <span className="text-xs text-muted-foreground">shipped</span>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-medium tabular-nums text-muted-foreground">
              {deprioritized}
            </span>
            <span className="text-xs text-muted-foreground">deprioritized</span>
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-muted">
          {openPct > 0 && (
            <div
              className="bg-foreground/70"
              style={{ width: `${openPct}%` }}
            />
          )}
          {shippedPct > 0 && (
            <div
              className="bg-emerald-500"
              style={{ width: `${shippedPct}%` }}
            />
          )}
          {deprioritizedPct > 0 && (
            <div
              className="bg-muted-foreground/30"
              style={{ width: `${deprioritizedPct}%` }}
            />
          )}
        </div>

        {/* Ship rate */}
        <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>Ship rate (excl. deprioritized)</span>
          <span
            className={`font-medium ${shipRate >= 50 ? "text-emerald-600 dark:text-emerald-400" : ""}`}
          >
            {shipRate}%
          </span>
        </div>
      </div>
    </div>
  );
}
