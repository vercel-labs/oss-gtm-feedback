import useSWR from "swr";

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch user");
  return response.json();
};

export function useUser(userId: string | null | undefined) {
  const key = userId ? `/api/users/${encodeURIComponent(userId)}` : null;

  const { data, error, isLoading, mutate } = useSWR(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    user: data?.user ?? null,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
