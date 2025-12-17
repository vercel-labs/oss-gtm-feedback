"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useQueryStates } from "nuqs";

import { FilterFeedback } from "@/components/filter-feedback";
import { Input } from "@/components/ui/input";
import type { ProductArea } from "@feedback/db/types";

import { feedbackSearchParams } from "../search-params";

interface FeedbackHeaderProps {
  productAreas: Pick<ProductArea, "id" | "name" | "slug">[];
}

export default function FeedbackHeader({ productAreas }: FeedbackHeaderProps) {
  const [searchParams, setSearchParams] = useQueryStates(feedbackSearchParams);

  return (
    <div className="flex items-center justify-between gap-4">
      <FilterFeedback productAreas={productAreas} />
      <div className="relative max-w-md">
        <Input
          id="search"
          type="text"
          placeholder="Search requests..."
          value={searchParams.q}
          onChange={(e) =>
            setSearchParams({ q: e.target.value }, { shallow: false })
          }
          className="min-w-[150px] rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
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
    </div>
  );
}
