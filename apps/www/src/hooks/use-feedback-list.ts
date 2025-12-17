"use client";

import { useMemo } from "react";
import useSWR from "swr";

type FeedbackSummary = {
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

export function useFeedbackList(searchTerm: string = "") {
  const {
    data: allFeedback = [],
    error,
    isLoading,
    mutate,
  } = useSWR<FeedbackSummary[]>("/api/feedback", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  const filteredFeedback = useMemo(() => {
    if (!searchTerm.trim()) {
      return allFeedback.slice(0, 10); // Return first 10 items when no search term
    }

    const normalizedSearch = searchTerm.toLowerCase().trim();
    return allFeedback
      .filter(
        (item) =>
          item.title.toLowerCase().includes(normalizedSearch) ||
          item.slug?.toLowerCase().includes(normalizedSearch),
      )
      .slice(0, 10);
  }, [allFeedback, searchTerm]);

  return {
    feedback: filteredFeedback,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
    hasResults: filteredFeedback.length > 0,
  };
}
