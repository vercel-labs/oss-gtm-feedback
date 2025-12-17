"use client";

import { Badge } from "@/components/ui/badge";
import { useOpportunitiesByAccount } from "@/hooks/use-opportunities-by-account";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { formatARR } from "@/lib/format";
import { cn } from "@/lib/utils";

interface OpportunitiesPickerProps {
  accountId: string;
  error?: string;
}

/**
 * Replicates the opportunity pill UI used elsewhere in the app to show
 * Salesforce opportunities with status, value, and close date information.
 */
export function OpportunitiesPicker({
  accountId,
  error,
}: OpportunitiesPickerProps) {
  const {
    opportunities,
    loading,
    error: loadingError,
  } = useOpportunitiesByAccount(accountId);

  const { opportunityId, setOpportunityId } = useSharedQueryStates();

  if (loading) {
    return (
      <div className="mt-2 flex w-full items-center gap-2 overflow-x-auto">
        {new Array(3).fill(0).map((_, index) => (
          <div
            key={index.toString()}
            className="h-[66px] w-40 animate-pulse rounded-md bg-muted"
          />
        ))}
      </div>
    );
  }

  if (loadingError) {
    return (
      <div className="text-destructive text-sm" role="alert">
        {loadingError}
      </div>
    );
  }

  if (!opportunities.length) {
    return (
      <div>
        <div className="mb-6 text-muted-foreground text-sm">
          No opportunities found for this account.
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mt-2 flex w-full items-center gap-2 overflow-x-auto">
        <input type="hidden" name="opportunityId" value={opportunityId || ""} />
        {opportunities.map((opportunity) => {
          const formattedCloseDate = opportunity.closeDate
            ? new Date(opportunity.closeDate).toLocaleDateString()
            : null;

          return (
            <button
              type="button"
              key={opportunity.id}
              className={cn(
                "max-w-max flex-1 cursor-pointer rounded-lg bg-[#FDFDFD] p-3 text-left ring-1 ring-inset transition-all hover:shadow-sm",
                opportunityId === opportunity.id
                  ? "ring-blue-700"
                  : "ring-[#eee]",
                error && !opportunityId && "ring-destructive",
              )}
              onClick={() => setOpportunityId(opportunity.id)}
            >
              <p
                className={cn(
                  "w-full truncate font-medium text-sm leading-tight transition-colors",
                  opportunityId === opportunity.id
                    ? "text-blue-700"
                    : "text-foreground",
                )}
              >
                {opportunity.name}
              </p>
              <div className="mt-1 flex w-full items-center gap-2">
                <Badge className="whitespace-nowrap bg-muted text-foreground">
                  {opportunity.stage}
                </Badge>
                <Badge className="whitespace-nowrap bg-muted text-foreground">
                  {formatARR(opportunity.arr ?? 0)}
                </Badge>
                {formattedCloseDate && (
                  <Badge className="whitespace-nowrap bg-muted text-foreground">
                    {formattedCloseDate}
                  </Badge>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
