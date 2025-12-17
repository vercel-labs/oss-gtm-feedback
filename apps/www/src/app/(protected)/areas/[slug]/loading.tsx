import { ChartNoAxesCombined } from "lucide-react";

import PageWrapper from "@/components/page-wrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 flex w-full max-w-4xl flex-shrink-0 flex-col items-center space-y-4 px-4">
        <Skeleton className="h-[60px] w-1/2 bg-neutral-300 dark:bg-neutral-700" />
        <Skeleton className="h-6 w-2/3 bg-neutral-200 dark:bg-neutral-800" />
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <div className="flex-shrink-0">
          <div className="flex items-center justify-between gap-4">
            <Button
              variant="outline"
              className="cursor-pointer rounded-xl text-muted-foreground dark:text-neutral-400 shadow-sm"
            >
              Filters
            </Button>
            <div className="flex items-center gap-2">
              <div className="relative max-w-md">
                <Input
                  id="search"
                  type="text"
                  placeholder="Search for requests..."
                  className="min-w-[150px] rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
                />
              </div>
              <div className="inline-flex min-w-max cursor-pointer items-center gap-1.5 rounded-xl bg-card px-4 py-2 text-muted-foreground dark:text-neutral-400 text-sm shadow-sm ring-1 ring-neutral-200 dark:ring-neutral-700 hover:bg-muted">
                <ChartNoAxesCombined className="size-4" />
                Analytics
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
