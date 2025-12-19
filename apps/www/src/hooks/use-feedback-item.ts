import useSWR from "swr";

import type {
  FeedbackWithUser,
  Request,
  SfdcAccount,
} from "@feedback/db/types";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch");
  return response.json();
};

interface FeedbackData {
  feedback:
    | (FeedbackWithUser & {
        request: Pick<Request, "id" | "title" | "slug">;
      })
    | null;
  account: SfdcAccount | null;
}

export function useFeedback(feedbackId: string | null | undefined) {
  const key = feedbackId
    ? `/api/feedback/${encodeURIComponent(feedbackId)}`
    : null;

  const { data, error, isLoading, mutate } = useSWR<FeedbackData>(
    key,
    fetcher,
    {
      revalidateOnFocus: false,
      shouldRetryOnError: false,
    },
  );

  return {
    feedback: data?.feedback ?? null,
    account: data?.account ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
