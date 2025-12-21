import { TrendingDown, TrendingUp } from "lucide-react";

import { getAreaTrendMetrics } from "@/lib/queries/analytics";

export async function TrendCards({ areaId }: { areaId: string }) {
  const metrics = await getAreaTrendMetrics(areaId, 30);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {/* New Requests Card */}
      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between">
          <span className="text-sm text-muted-foreground">New Requests</span>
          {metrics.requestsChange !== null && (
            <TrendBadge change={metrics.requestsChange} />
          )}
        </div>
        <p className="mt-2 text-4xl font-semibold tabular-nums tracking-tight">
          {metrics.newRequests.toLocaleString()}
        </p>
        <div className="mt-3 space-y-0.5">
          {metrics.requestsChange !== null && (
            <p className="flex items-center gap-1 text-sm">
              {metrics.requestsChange >= 0 ? (
                <>
                  <span className="font-medium">Trending up this month</span>
                  <TrendingUp className="size-4" />
                </>
              ) : (
                <>
                  <span className="font-medium">
                    Down {Math.abs(metrics.requestsChange)}% this month
                  </span>
                  <TrendingDown className="size-4" />
                </>
              )}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            vs. {metrics.prevRequests} last month
          </p>
        </div>
      </div>

      {/* New Feedback Card */}
      <div className="rounded-xl border bg-card p-5">
        <div className="flex items-start justify-between">
          <span className="text-sm text-muted-foreground">New Feedback</span>
          {metrics.feedbackChange !== null && (
            <TrendBadge change={metrics.feedbackChange} />
          )}
        </div>
        <p className="mt-2 text-4xl font-semibold tabular-nums tracking-tight">
          {metrics.newFeedback.toLocaleString()}
        </p>
        <div className="mt-3 space-y-0.5">
          {metrics.feedbackChange !== null && (
            <p className="flex items-center gap-1 text-sm">
              {metrics.feedbackChange >= 0 ? (
                <>
                  <span className="font-medium">Trending up this month</span>
                  <TrendingUp className="size-4" />
                </>
              ) : (
                <>
                  <span className="font-medium">
                    Down {Math.abs(metrics.feedbackChange)}% this month
                  </span>
                  <TrendingDown className="size-4" />
                </>
              )}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            vs. {metrics.prevFeedback} last month
          </p>
        </div>
      </div>
    </div>
  );
}

function TrendBadge({ change }: { change: number }) {
  const isPositive = change > 0;
  const isNegative = change < 0;

  const colorClass = isPositive
    ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
    : isNegative
      ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
      : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";

  return (
    <div
      className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${colorClass}`}
    >
      {isPositive ? (
        <TrendingUp className="size-3" />
      ) : isNegative ? (
        <TrendingDown className="size-3" />
      ) : null}
      <span>
        {isPositive ? "+" : ""}
        {change}%
      </span>
    </div>
  );
}
