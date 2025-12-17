"use client";

import useSWR from "swr";

type ProductAreaResponse = {
  success: boolean;
  areas: Array<{
    id: string;
    name: string;
    slug: string;
  }>;
  message?: string;
};

const fetcher = async (url: string) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data: ProductAreaResponse = await response.json();
  if (!data.success) {
    throw new Error(data.message || "Failed to fetch product areas");
  }

  return data.areas;
};

export function useProductAreas() {
  const {
    data: areas = [],
    error,
    isLoading,
    mutate,
  } = useSWR<ProductAreaResponse["areas"]>("/api/areas", fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
  });

  return {
    areas,
    loading: isLoading,
    error: error ? (error as Error).message : null,
    mutate,
  };
}
