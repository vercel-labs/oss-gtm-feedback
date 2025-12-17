import { Skeleton } from "@/components/ui/skeleton";

import { InsightsLoading } from "./insights-loading";

export function AreaInsightsSkeleton() {
  return <InsightsLoading />;
}

export function TrendCardsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {["requests", "entries"].map((id) => (
        <div key={id} className="rounded-xl border bg-card p-5">
          <div className="flex items-start justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
          <Skeleton className="mt-3 h-10 w-20" />
          <div className="mt-4 space-y-1.5">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}
