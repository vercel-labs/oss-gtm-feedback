import { AlertTriangle } from "lucide-react";

import type { DealbreakersMetricProps } from "@/lib/area-insights/schema";
import { formatARR } from "@/lib/format";
import Link from "next/link";

interface Props extends DealbreakersMetricProps {
  areaSlug: string;
}

export function DealbreakersMetric({
  count,
  totalArr,
  topItems,
  areaSlug,
}: Props) {
  return (
    <div className="overflow-hidden rounded-lg border border-red-200 bg-gradient-to-br from-red-50 to-white dark:border-red-900/30 dark:from-red-950/20 dark:to-background">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-red-100 bg-red-50/50 px-4 py-2.5 dark:border-red-900/20 dark:bg-red-950/30">
        <div className="flex items-center gap-2">
          <AlertTriangle className="size-4 text-red-500" />
          <span className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-400">
            Dealbreakers
          </span>
        </div>
        {count > 0 ? (
          <Link
            href={`/areas/${areaSlug}?severity=high`}
            className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white transition-colors hover:bg-red-600"
          >
            {count} open {count > 3 ? "• View all" : ""}
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">None</span>
        )}
      </div>

      {/* Content */}
      <div className="p-4">
        {/* ARR at risk - prominent display */}
        <div className="mb-4">
          <p className="text-2xl font-bold tracking-tight text-red-600 dark:text-red-400">
            {formatARR(totalArr).replace(" ARR", "")}
          </p>
          <p className="text-xs text-muted-foreground">revenue at risk</p>
        </div>

        {/* Top items */}
        {topItems.length > 0 && (
          <div className="space-y-2">
            {topItems.slice(0, 3).map((item, index) => (
              <a
                key={item.slug}
                href={`/requests/${item.slug}`}
                className="group flex items-start gap-3 rounded-md p-2 transition-colors hover:bg-red-50 dark:hover:bg-red-950/30"
              >
                <span className="flex size-5 shrink-0 items-center justify-center rounded bg-red-100 text-[10px] font-bold text-red-600 dark:bg-red-900/50 dark:text-red-400">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-foreground group-hover:text-red-600 dark:group-hover:text-red-400">
                    {item.title}
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {formatARR(item.arr).replace(" ARR", "")} ·{" "}
                    {item.entryCount}{" "}
                    {item.entryCount === 1 ? "entry" : "entries"}
                  </p>
                </div>
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
