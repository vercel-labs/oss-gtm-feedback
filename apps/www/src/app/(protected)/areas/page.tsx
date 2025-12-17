import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";

import PageWrapper from "@/components/page-wrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import AreasGridWrapper from "./ui/areas-grid-wrapper";
import { FilterAreas } from "./ui/filter-areas";
import SearchAreasInput from "./ui/search-areas-input";

export const metadata: Metadata = {
  title: "Product Areas",
  description:
    "Explore feedback organized by product areas and teams with metrics and statistics",
  openGraph: {
    title: "Product Areas",
    description:
      "Explore feedback organized by product areas and teams with metrics and statistics",
    type: "website",
    url: "/areas",
    siteName: "gtm/feedback",
    images: ["/og"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Product Areas",
    description:
      "Explore feedback organized by product areas and teams with metrics and statistics",
    images: ["/og"],
  },
};

interface Props {
  searchParams: Promise<SearchParams>;
}

export default function AreasPage({ searchParams }: Props) {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          Product Areas
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Explore feedback organized by product areas and teams with metrics and
          revenue impact.
        </p>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3">
        <div className="mx-auto flex items-center gap-3 px-4">
          <Suspense
            fallback={
              <>
                <div className="relative w-full max-w-md">
                  <Input
                    id="search"
                    type="text"
                    placeholder="Search areas..."
                    className="min-w-[150px] rounded-xl bg-card pr-10 text-center text-card-foreground shadow-sm"
                  />
                </div>
                <Button
                  variant="outline"
                  className="cursor-pointer rounded-xl text-muted-foreground shadow-sm"
                >
                  Filters
                </Button>
              </>
            }
          >
            <SearchAreasInput />
            <FilterAreas />
          </Suspense>
        </div>
        <AreasGridWrapper searchParams={searchParams} />
      </div>
    </PageWrapper>
  );
}
