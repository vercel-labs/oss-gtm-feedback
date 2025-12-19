"use client";

import {
  BanknoteIcon,
  CalendarIcon,
  CheckIcon,
  ChevronDownIcon,
} from "lucide-react";
import { useId, useMemo, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useOpportunitiesByAccount } from "@/hooks/use-opportunities-by-account";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { cn } from "@/lib/utils";

const getStageInfo = (stage: string) => {
  const lowerStage = stage?.toLowerCase() || "";

  if (lowerStage.includes("closed") && lowerStage.includes("won")) {
    return {
      text: "Won",
      dotColor: "bg-green-500",
      badgeText: "Won",
    };
  }

  if (lowerStage.includes("closed") && lowerStage.includes("lost")) {
    return {
      text: "Lost",
      dotColor: "bg-red-500",
      badgeText: "Lost",
    };
  }

  // Active opportunities (1-5) - extract stage name without number
  const match = stage.match(/(\d+)/);
  const stageNumber = match ? match[1] : stage;

  // Remove number and dash/hyphen from beginning of stage name
  const stageName = stage.replace(/^\d+\s*[-–—]\s*/, "").trim() || stage;

  return {
    text: stageNumber,
    dotColor: "bg-blue-500",
    badgeText: stageName,
  };
};

export function OpportunitiesDropdown({
  accountId,
  error,
  onChange,
}: {
  accountId: string;
  error?: string;
  onChange?: (opportunityId: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);

  const {
    opportunities,
    loading,
    error: loadingError,
  } = useOpportunitiesByAccount(accountId || "");

  const { opportunityId, setOpportunityId } = useSharedQueryStates();

  const selectedOpportunity = useMemo(() => {
    return opportunities.find((opp) => opp.id === opportunityId);
  }, [opportunities, opportunityId]);

  const selectedLabel = useMemo(() => {
    if (!selectedOpportunity) return "";
    return selectedOpportunity.name;
  }, [selectedOpportunity]);

  if (loadingError) {
    return (
      <div className="text-destructive text-sm" role="alert">
        {loadingError}
      </div>
    );
  }

  const isDisabled = !accountId || loading;
  const placeholderText = !accountId
    ? "Select an account first"
    : loading
      ? "Loading opportunities..."
      : selectedLabel || "Select opportunity";

  return (
    <>
      <input type="hidden" name="opportunityId" value={opportunityId || ""} />

      <Popover modal={true} open={open && !isDisabled} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {/** biome-ignore lint/a11y/useSemanticElements: shadcn/ui recommended */}
          <Button
            id={id}
            disabled={isDisabled}
            variant="outline"
            role="combobox"
            aria-expanded={open && !isDisabled}
            className={cn(
              "w-full justify-between border-input bg-background px-3 font-normal outline-none outline-offset-0 hover:bg-background focus-visible:outline-[3px]",
              error && !opportunityId && "border-destructive",
            )}
          >
            <div className="flex min-w-0 items-center gap-2">
              {opportunityId && selectedOpportunity && !isDisabled && (
                <div
                  className={cn(
                    "size-2 shrink-0 rounded-full",
                    getStageInfo(selectedOpportunity.stage || "").dotColor,
                  )}
                />
              )}
              <span
                className={cn(
                  "truncate text-left",
                  (!opportunityId || isDisabled) && "text-muted-foreground",
                )}
              >
                {placeholderText}
              </span>
            </div>
            <ChevronDownIcon
              size={16}
              className="ml-2 shrink-0 text-muted-foreground/80"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-[var(--radix-popper-anchor-width)] border-input p-0"
          align="start"
        >
          <Command>
            <CommandList>
              {loading && accountId && (
                <CommandEmpty>
                  <div className="flex items-center justify-center gap-2 text-muted-foreground text-sm">
                    Loading opportunities...
                  </div>
                </CommandEmpty>
              )}

              {!loading && accountId && !opportunities.length && (
                <CommandEmpty>
                  <div className="py-2 text-center text-muted-foreground text-sm">
                    No opportunities found. Entry will show $0 ARR.
                  </div>
                </CommandEmpty>
              )}

              <CommandGroup>
                {opportunities.map((opportunity) => {
                  const formattedCloseDate = opportunity.closeDate
                    ? new Date(opportunity.closeDate).toLocaleDateString()
                    : null;

                  const stageInfo = getStageInfo(opportunity.stage || "");

                  return (
                    <CommandItem
                      key={opportunity.id}
                      value={opportunity.id}
                      keywords={opportunity.name.split(/\s+/).filter(Boolean)}
                      onSelect={() => {
                        const newValue =
                          opportunityId === opportunity.id
                            ? ""
                            : opportunity.id;
                        setOpportunityId(
                          opportunityId === opportunity.id
                            ? null
                            : opportunity.id,
                        );
                        onChange?.(newValue);
                        setOpen(false);
                      }}
                      className="relative flex py-3 pr-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-xs">
                          {opportunity.name}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <div className="flex select-none items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-typography-secondary dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                            <div
                              className={cn(
                                "size-1.5 rounded-full",
                                stageInfo.dotColor,
                              )}
                            />
                            <span className="font-medium text-[10px]">
                              {stageInfo.badgeText}
                            </span>
                          </div>
                          <div className="flex select-none items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-typography-secondary dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                            <BanknoteIcon className="size-2.5" />
                            <span className="font-medium text-[10px]">
                              {new Intl.NumberFormat("en-US", {
                                style: "currency",
                                currency: "USD",
                                maximumFractionDigits: 0,
                              }).format(opportunity.arr ?? 0)}
                            </span>
                          </div>
                          {formattedCloseDate && (
                            <div className="flex select-none items-center gap-1 rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-typography-secondary dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300">
                              <CalendarIcon className="size-2.5" />
                              <span className="font-medium text-[10px]">
                                {formattedCloseDate}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                      {opportunityId === opportunity.id && (
                        <CheckIcon size={16} className="shrink-0" />
                      )}
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}
