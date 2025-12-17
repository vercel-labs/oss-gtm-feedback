import PageWrapper from "@/components/page-wrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageWrapper className="space-y-12 pb-16 dark:bg-[#0a0a0a]">
      {/* Hero Section */}
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        {/* Title */}
        <Skeleton className="mx-auto h-16 w-3/4 bg-neutral-300 dark:bg-neutral-700" />

        {/* Description */}
        <div className="space-y-2">
          <Skeleton className="mx-auto h-4 w-full bg-neutral-200 dark:bg-neutral-800" />
          <Skeleton className="mx-auto h-4 w-2/3 bg-neutral-200 dark:bg-neutral-800" />
        </div>

        {/* Badges */}
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {new Array(4).fill(0).map((_, index) => (
            <Skeleton
              key={index.toString()}
              className="h-8 w-[100px] rounded-full bg-neutral-300 dark:bg-neutral-800"
            />
          ))}
        </div>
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
                  placeholder="Search feedback..."
                  className="min-w-[150px] rounded-xl bg-card pr-10 text-card-foreground shadow-sm"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
