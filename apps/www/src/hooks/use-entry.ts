import useSWR from "swr";

import type {
  EntryWithUser,
  FeedbackItem,
  SfdcAccount,
} from "@feedback/db/types";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch");
  return response.json();
};

interface EntryData {
  entry:
    | (EntryWithUser & {
        feedback: Pick<FeedbackItem, "id" | "title" | "slug">;
      })
    | null;
  account: SfdcAccount | null;
}

export function useEntry(entryId: string | null | undefined) {
  const key = entryId ? `/api/entries/${encodeURIComponent(entryId)}` : null;

  const { data, error, isLoading, mutate } = useSWR<EntryData>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    entry: data?.entry ?? null,
    account: data?.account ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
