import useSWR from "swr";

import type { SearchResults } from "@/lib/search/types";

const fetcher = async (url: string): Promise<SearchResults> => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to search");
  return response.json();
};

export function useSearch(query: string, limit: number = 20) {
  const trimmedQuery = query.trim();
  const searchKey = trimmedQuery
    ? `/api/search?q=${encodeURIComponent(trimmedQuery)}&limit=${limit}`
    : null;

  return useSWR<SearchResults>(searchKey, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    dedupingInterval: 2000,
    focusThrottleInterval: 30000,
  });
}
