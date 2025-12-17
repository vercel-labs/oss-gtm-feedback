"use client";

import { GalleryVerticalEnd, Loader2, Search, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useSearchParams } from "next/navigation";
import React from "react";

import EntryCard from "@/components/entry-card";
import { Input } from "@/components/ui/input";
import { useAccounts } from "@/hooks/use-accounts";
import { useSearchFilter } from "@/hooks/use-search-filter";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { EntryWithUser, SfdcAccount } from "@feedback/db/types";
import { cn } from "@/lib/utils";

interface Props {
  entries: EntryWithUser[];
  onEntryClose?: () => void;
  isInSheet?: boolean;
  accountsMap?: Map<string, SfdcAccount>;
}

export const EntriesSection = React.memo(function EntriesSection({
  entries,
  onEntryClose,
  isInSheet = false,
  accountsMap: externalAccountsMap,
}: Props) {
  const searchParams = useSearchParams();
  const entryId = searchParams.get("eid");
  const { setEntryId } = useSharedQueryStates();

  // Get unique account IDs from entries
  const uniqueAccountIds = React.useMemo(() => {
    const ids = new Set(entries.map((entry) => entry.accountId));
    return Array.from(ids);
  }, [entries]);

  // Fetch accounts for all unique account IDs
  const { accounts } = useAccounts(uniqueAccountIds);

  // Build accounts map from the fetched data
  const accountsMap = React.useMemo(() => {
    if (externalAccountsMap) return externalAccountsMap;

    const map = new Map<string, SfdcAccount>();
    Object.entries(accounts).forEach(([accountId, data]) => {
      if (data.account) {
        map.set(accountId, data.account);
      }
    });
    return map;
  }, [externalAccountsMap, accounts]);

  const { searchQuery, setSearchQuery, isSearching, filteredEntries } =
    useSearchFilter(entries, entryId || "", accountsMap);

  return (
    <div className="space-y-4">
      <div
        className={cn(
          "flex items-center justify-between gap-6",
          isInSheet ? "" : "mx-4",
        )}
      >
        <div className="flex items-center gap-1.5 text-typography-secondary">
          <GalleryVerticalEnd className="size-5" />
          <span className="font-bold text-sm">Entries</span>
        </div>

        <motion.div
          className="relative"
          whileFocus={{ scale: 1.02 }}
          transition={{ duration: 0.2 }}
        >
          <Input
            className="peer w-full max-w-[250px] rounded-xl bg-[#fafafa] py-1.5 ps-8 pe-8 text-xs transition-all duration-200 focus:outline-none focus-visible:ring-0"
            placeholder="Search feedback..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <div className="pointer-events-none absolute inset-y-0 start-0 flex items-center justify-center ps-3 text-muted-foreground/80 peer-disabled:opacity-50">
            <AnimatePresence mode="wait">
              {isSearching ? (
                <motion.div
                  key="searching"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <Loader2 size={16} className="animate-spin" />
                </motion.div>
              ) : (
                <motion.div
                  key="search"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{
                    opacity: searchQuery ? 0.7 : 1,
                    scale: searchQuery ? 0.9 : 1,
                  }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <Search size={16} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {/* Clear button when there's text */}
          <AnimatePresence>
            {searchQuery.trim() && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.2 }}
                className="absolute inset-y-0 end-0 flex items-center justify-center pe-3"
              >
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setEntryId(null);
                  }}
                  className="flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X size={12} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="wait">
          {filteredEntries.length > 0 ? (
            <motion.div
              key={`entries-${searchQuery}-${filteredEntries.length}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className={cn(
                "",
                isInSheet
                  ? "space-y-4"
                  : "w-full max-w-screen-xl columns-1 gap-x-6 overflow-x-hidden p-4 pt-1 sm:columns-2",
              )}
            >
              {filteredEntries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.15,
                    delay: Math.min(index * 0.01, 0.1), // Reduced delay and capped
                  }}
                  className={
                    !isInSheet
                      ? "mb-4 inline-block w-full break-inside-avoid"
                      : undefined
                  }
                >
                  <EntryCard
                    entry={entry}
                    onClose={onEntryClose ?? undefined}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : searchQuery.trim() ? (
            <motion.div
              key={`no-results-${searchQuery}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="py-8 text-center text-muted-foreground"
            >
              <p>No entries found matching "{searchQuery}"</p>
            </motion.div>
          ) : (
            <motion.div
              key="all-entries"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.1 }}
              className={
                isInSheet
                  ? "space-y-4"
                  : "mx-auto w-full max-w-screen-xl columns-1 gap-x-6 overflow-x-hidden sm:columns-2"
              }
            >
              {entries.map((entry, index) => (
                <motion.div
                  key={entry.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.15,
                    delay: Math.min(index * 0.01, 0.1), // Reduced delay and capped
                  }}
                  className={
                    !isInSheet
                      ? "mb-4 inline-block w-full break-inside-avoid"
                      : undefined
                  }
                >
                  <EntryCard
                    entry={entry}
                    onClose={onEntryClose ?? undefined}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
});
