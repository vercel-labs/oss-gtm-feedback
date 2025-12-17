import PageWrapper from "@/components/page-wrapper";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function UserProfileByIdLoading() {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        {/* Avatar skeleton */}
        <div className="mx-auto size-20 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-700" />

        {/* Name skeleton */}
        <div className="mx-auto h-16 w-96 max-w-full animate-pulse rounded-lg bg-neutral-200 dark:bg-neutral-700" />

        {/* Badges skeleton */}
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i.toString()}
              className={cn(
                "h-8 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800",
                i === 0 ? "w-24" : "w-40",
              )}
            />
          ))}
        </div>
      </div>

      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-4xl flex-1 flex-col space-y-3 px-4">
        <Card className="p-0">
          <CardContent className="flex-1 divide-y overflow-y-auto p-0">
            {/* Feedback items skeleton */}
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index.toString()}
                className="flex flex-1 items-start justify-between gap-4 p-3 md:gap-24"
              >
                <div className="flex-1 space-y-2">
                  {/* Title and badges row */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Skeleton className="h-4 w-48 bg-neutral-300 dark:bg-neutral-700" />
                    <Skeleton className="h-5 w-12 bg-neutral-200 dark:bg-neutral-800" />
                    <Skeleton className="h-5 w-16 bg-neutral-200 dark:bg-neutral-800" />
                    <Skeleton className="h-5 w-14 bg-neutral-200 dark:bg-neutral-800" />
                  </div>
                  {/* Description skeleton */}
                  <div className="space-y-1">
                    <Skeleton className="h-3 w-full bg-neutral-200 dark:bg-neutral-800" />
                    <Skeleton className="h-3 w-3/4 bg-neutral-200 dark:bg-neutral-800" />
                    <Skeleton className="h-3 w-1/2 bg-neutral-200 dark:bg-neutral-800" />
                  </div>
                </div>
                {/* Date skeleton */}
                <Skeleton className="h-3 w-20 flex-none bg-neutral-200 dark:bg-neutral-800" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
