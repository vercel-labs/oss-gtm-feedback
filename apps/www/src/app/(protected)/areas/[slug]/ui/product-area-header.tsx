"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useQueryStates } from "nuqs";
import type { PropsWithChildren, ReactNode } from "react";

import { FilterFeedback } from "@/components/filter-feedback";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

import { feedbackSearchParams } from "../../../requests/search-params";

interface Props extends PropsWithChildren {
  areaName: string;
  accordionTrigger: ReactNode;
}

export default function ProductAreaHeader({
  areaName,
  accordionTrigger,
  children,
}: Props) {
  const [searchParams, setSearchParams] = useQueryStates(feedbackSearchParams);

  const isAnalyticsOpen = searchParams.sa ?? false;

  const handleOpenChange = (open: boolean) => {
    setSearchParams({ sa: open || null }, { shallow: true });
  };

  return (
    <Sheet open={isAnalyticsOpen} onOpenChange={handleOpenChange}>
      <div className="flex items-center justify-between gap-4">
        <FilterFeedback />
        <div className="flex items-center gap-2">
          <div className="relative max-w-md">
            <Input
              id="search"
              type="text"
              placeholder="Search for requests..."
              value={searchParams.q}
              onChange={(e) =>
                setSearchParams({ q: e.target.value }, { shallow: false })
              }
              className="rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
            />
            <AnimatePresence>
              {searchParams.q && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  onClick={() => setSearchParams({ q: "" }, { shallow: false })}
                  className="-translate-y-1/2 absolute top-1/2 right-3 text-muted-foreground transition-colors hover:text-foreground"
                >
                  <X className="size-4" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
          {/* Trigger opens the sheet by updating the URL */}
          <button
            type="button"
            onClick={() => handleOpenChange(true)}
            className="appearance-none border-0 bg-transparent p-0"
          >
            {accordionTrigger}
          </button>
        </div>
      </div>
      <SheetContent side="right" className="w-full sm:max-w-4xl lg:max-w-5xl">
        <SheetHeader className="pb-0">
          <SheetTitle>{areaName} Analytics</SheetTitle>
          <SheetDescription>
            Demand, impact, and execution metrics for this product area
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-8rem)] px-4 pb-0">
          {children}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
