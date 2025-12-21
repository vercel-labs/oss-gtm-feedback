import { parseAsString, useQueryState } from "nuqs";
import { useEffect, useMemo, useState } from "react";

import { useDebouncedCallback } from "@/hooks/use-debounced-callback";
import type { FeedbackWithUser, SfdcAccount } from "@feedback/db/types";

export function useSearchFilter(
  entries: FeedbackWithUser[],
  defaultValue = "",
  accountsMap?: Map<string, SfdcAccount>,
) {
  const [isSearching, setIsSearching] = useState(false);

  const [searchQuery, setSearchQuery] = useQueryState(
    "q",
    parseAsString.withDefault(defaultValue).withOptions({
      clearOnDefault: true,
    }),
  );

  // Debounced search indicator to avoid excessive state updates
  const debouncedSetSearching = useDebouncedCallback((searching: boolean) => {
    setIsSearching(searching);
  }, 150);

  // Track when we're actually searching/filtering with debounced updates
  useEffect(() => {
    if (searchQuery.trim()) {
      setIsSearching(true);
      debouncedSetSearching(false);
    } else {
      setIsSearching(false);
    }
  }, [searchQuery, debouncedSetSearching]);

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return entries;

    const query = searchQuery.toLowerCase();
    return entries.filter((entry) => {
      // Search by account name (if available), accountId, description, then id in that order
      const account = accountsMap?.get(entry.accountId);
      const accountName = account?.name?.toLowerCase();

      return (
        accountName?.includes(query) ||
        entry.description?.toLowerCase().includes(query) ||
        entry.id.toLowerCase().includes(query) ||
        entry.accountId?.toLowerCase().includes(query)
      );
    });
  }, [entries, searchQuery, accountsMap]);

  return {
    searchQuery,
    setSearchQuery,
    isSearching,
    filteredEntries,
  };
}
