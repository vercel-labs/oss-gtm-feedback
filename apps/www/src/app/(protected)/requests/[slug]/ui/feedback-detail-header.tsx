"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useQueryStates } from "nuqs";

import { FilterEntries } from "@/components/filter-entries";
import { Input } from "@/components/ui/input";
import useSharedQueryStates from "@/hooks/use-shared-query-states";

import { feedbackDetailSearchParams } from "../search-params";

export default function FeedbackDetailHeader() {
  const [searchParams, setSearchParams] = useQueryStates(
    feedbackDetailSearchParams,
  );
  const { feedbackId, setFeedbackId } = useSharedQueryStates();

  // Use feedbackId if present, otherwise use q
  const searchValue = feedbackId || searchParams.q;

  const handleClearSearch = () => {
    setSearchParams({ q: "" }, { shallow: false });
    setFeedbackId(null);
  };

  const handleSearchChange = (value: string) => {
    setSearchParams({ q: value }, { shallow: false });
    if (feedbackId) {
      setFeedbackId(null);
    }
  };

  return (
    <div className="flex items-center justify-between gap-4">
      <FilterEntries />
      <div className="relative max-w-md">
        <Input
          id="search"
          type="text"
          placeholder="Search feedback..."
          value={searchValue}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="min-w-[150px] rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
        />
        <AnimatePresence>
          {searchValue && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              onClick={handleClearSearch}
              className="-translate-y-1/2 absolute top-1/2 right-3 text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="size-4" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
