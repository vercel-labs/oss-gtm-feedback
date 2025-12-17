"use client";

import useSWR from "swr";

import type { FeedbackItem } from "@feedback/db/types";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch feedback");
  }
  const data = await response.json();
  return data.feedback;
};

export function useFeedback(feedbackId: string | null | undefined) {
  const key = feedbackId
    ? `/api/feedback/${encodeURIComponent(feedbackId)}`
    : null;

  const { data, error, isLoading, mutate } = useSWR<FeedbackItem>(
    key,
    fetcher,
    { revalidateOnFocus: false, shouldRetryOnError: false },
  );

  return {
    feedback: data ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
