"use client";

import { CircleX } from "lucide-react";
import { useQueryStates } from "nuqs";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuPortal,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type FilterItem = {
  label: string;
  icon?: ReactNode;
  value: string;
};

export type FilterSubsection = {
  label: string;
  icon: ReactNode;
  paramKey: string;
  value?: string; // For direct items without sub-items
  tooltip?: string; // Tooltip text for direct items
  items?: FilterItem[];
};

export type FilterSection = {
  label: string;
  icon: ReactNode;
  paramKey: string;
  items?: FilterSubsection[];
};

export type FilterConfig = {
  sections: FilterSection[];
  searchParams: Parameters<typeof useQueryStates>[0];
  clearAllValues: Record<string, unknown>;
  align?: "start" | "center" | "end";
};

export function DynamicFilters({
  sections,
  searchParams: searchParamsConfig,
  clearAllValues,
  align = "start",
}: FilterConfig) {
  const [searchParams, setSearchParams] = useQueryStates(searchParamsConfig);

  // Calculate number of active filters
  const activeFiltersCount = Object.entries(clearAllValues).filter(
    ([key, defaultValue]) => searchParams[key] !== defaultValue,
  ).length;

  const handleItemClick = (
    paramKey: string,
    value: string,
    currentActive?: string | null,
  ) => {
    // Toggle behavior: if clicking current active item, clear it
    if (currentActive === value) {
      setSearchParams({ [paramKey]: null }, { shallow: false });
    } else {
      setSearchParams({ [paramKey]: value }, { shallow: false });
    }
  };

  const handleClearAll = () => {
    setSearchParams(clearAllValues, { shallow: false });
  };

  return (
    <TooltipProvider>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            className={`cursor-pointer rounded-xl shadow-sm ${
              activeFiltersCount === 0 ? "text-muted-foreground" : ""
            }`}
          >
            Filters
            {activeFiltersCount > 0 && (
              <span className="h-5 w-5 rounded-full bg-primary px-1.5 py-0.5 text-primary-foreground text-xs">
                {activeFiltersCount}
              </span>
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56 rounded-xl" align={align}>
          {sections.map((section, sectionIndex) => (
            <div key={section.label}>
              {sectionIndex === 0 ? (
                <DropdownMenuLabel>{section.label}</DropdownMenuLabel>
              ) : (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>{section.label}</DropdownMenuLabel>
                </>
              )}
              <DropdownMenuGroup>
                {section.items?.map((subsection) => (
                  <div key={subsection.label}>
                    {subsection.items ? (
                      // Subsection with items (submenu)
                      <DropdownMenuSub>
                        <DropdownMenuSubTrigger className="relative gap-1.5 rounded-lg">
                          {subsection.icon}
                          {subsection.label}
                          {subsection.items?.some(
                            (item) =>
                              searchParams[subsection.paramKey] === item.value,
                          ) && (
                            <div className="-translate-y-1/2 absolute top-1/2 right-8 size-2 rounded-full bg-blue-500" />
                          )}
                        </DropdownMenuSubTrigger>
                        <DropdownMenuPortal>
                          <DropdownMenuSubContent className="max-h-60 overflow-y-auto rounded-xl">
                            {subsection.items?.map((item) => (
                              <DropdownMenuItem
                                key={item.value}
                                className={`rounded-lg ${
                                  searchParams[subsection.paramKey] ===
                                  item.value
                                    ? "bg-muted"
                                    : ""
                                }`}
                                onClick={() =>
                                  handleItemClick(
                                    subsection.paramKey,
                                    item.value,
                                    searchParams[subsection.paramKey],
                                  )
                                }
                              >
                                {item.icon}
                                {item.label}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuPortal>
                      </DropdownMenuSub>
                    ) : (
                      // Direct item (no submenu)
                      <div>
                        {subsection.tooltip ? (
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <DropdownMenuItem
                                className={`relative gap-1.5 rounded-lg ${
                                  searchParams[subsection.paramKey] ===
                                  subsection.value
                                    ? "bg-muted"
                                    : ""
                                }`}
                                onClick={() => {
                                  if (subsection.value) {
                                    handleItemClick(
                                      subsection.paramKey,
                                      subsection.value,
                                      searchParams[subsection.paramKey],
                                    );
                                  }
                                }}
                              >
                                {subsection.icon}
                                {subsection.label}
                                {searchParams[subsection.paramKey] ===
                                  subsection.value && (
                                  <div className="ml-auto size-2 rounded-full bg-blue-500" />
                                )}
                              </DropdownMenuItem>
                            </TooltipTrigger>
                            <TooltipContent side="right" className="max-w-60">
                              <p className="text-center text-sm">
                                {subsection.tooltip}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          <DropdownMenuItem
                            className={`relative gap-1.5 rounded-lg ${
                              searchParams[subsection.paramKey] ===
                              subsection.value
                                ? "bg-muted"
                                : ""
                            }`}
                            onClick={() => {
                              if (subsection.value) {
                                handleItemClick(
                                  subsection.paramKey,
                                  subsection.value,
                                  searchParams[subsection.paramKey],
                                );
                              }
                            }}
                          >
                            {subsection.icon}
                            {subsection.label}
                            {searchParams[subsection.paramKey] ===
                              subsection.value && (
                              <div className="ml-auto size-2 rounded-full bg-blue-500" />
                            )}
                          </DropdownMenuItem>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </DropdownMenuGroup>
            </div>
          ))}
          {activeFiltersCount > 0 && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="rounded-lg text-muted-foreground hover:text-foreground focus:text-foreground"
                onClick={handleClearAll}
              >
                <CircleX className="size-3.5" />
                Clear All Filters
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </TooltipProvider>
  );
}
