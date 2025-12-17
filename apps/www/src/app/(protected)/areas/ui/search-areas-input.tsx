"use client";

import { X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useQueryStates } from "nuqs";

import { Input } from "@/components/ui/input";

import { areasSearchParams } from "../search-params";

export default function SearchAreasInput() {
  const [params, setParams] = useQueryStates(areasSearchParams);

  return (
    <div className="relative w-full max-w-md">
      <Input
        id="search"
        type="text"
        value={params.q || ""}
        placeholder="Search areas..."
        onChange={(e) =>
          setParams({ q: e.target.value || null }, { shallow: false })
        }
        className="min-w-[150px] rounded-xl bg-card pr-10 text-center text-card-foreground shadow-sm"
      />
      <AnimatePresence>
        {params.q && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            onClick={() => setParams({ q: null }, { shallow: false })}
            className="-translate-y-1/2 absolute top-1/2 right-3 text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-4" />
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
