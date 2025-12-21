"use client";

import { useMemo } from "react";
import useSWR from "swr";

type RequestSummary = {
  id: string;
  title: string;
  slug: string | null;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }
  return response.json();
};

export function useRequestList(searchTerm: string = "") {
  const {
    data: allRequests = [],
    error,
    isLoading,
    mutate,
  } = useSWR<RequestSummary[]>("/api/requests", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  const filteredRequests = useMemo(() => {
    if (!searchTerm.trim()) {
      return allRequests.slice(0, 10); // Return first 10 items when no search term
    }

    const normalizedSearch = searchTerm.toLowerCase().trim();
    return allRequests
      .filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedSearch) ||
          item.slug?.toLowerCase().includes(normalizedSearch),
      )
      .slice(0, 10);
  }, [allRequests, searchTerm]);

  return {
    requests: filteredRequests,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
    hasResults: filteredRequests.length > 0,
  };
}
