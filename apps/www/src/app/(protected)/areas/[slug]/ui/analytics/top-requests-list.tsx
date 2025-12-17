import type { TopRequestsListProps } from "@/lib/area-insights/schema";
import { formatARR } from "@/lib/format";

export function TopRequestsList({ requests }: TopRequestsListProps) {
  if (requests.length === 0) return null;

  return (
    <div className="space-y-2 rounded-md border bg-background p-3">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Top Requests by Impact
      </span>
      <ul className="mt-1 space-y-1.5">
        {requests.slice(0, 4).map((request) => (
          <li
            key={request.slug}
            className="flex items-center justify-between gap-2 text-xs"
          >
            <div className="min-w-0">
              <p className="truncate font-medium">{request.title}</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {formatARR(request.arr).replace(" ARR", "")} ·{" "}
                {request.entryCount}{" "}
                {request.entryCount === 1 ? "entry" : "entries"} ·{" "}
                <span className="capitalize">
                  {request.highestSeverity} severity
                </span>
              </p>
            </div>
            <a
              href={`/requests/${request.slug}`}
              className="shrink-0 text-[11px] text-muted-foreground underline-offset-2 hover:underline"
            >
              View
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
