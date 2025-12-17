import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import PageWrapper from "@/components/page-wrapper";
import { wrappedEnabled } from "@/lib/flags";

export default async function WrappedLoading() {
  const isEnabled = await wrappedEnabled();

  if (!isEnabled) {
    return null;
  }

  const year = new Date().getFullYear();

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar pb-4 dark:bg-[#0a0a0a]">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          {year} Wrapped
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Your impact and contributions to GTM Feedback throughout the year
        </p>
      </div>

      <div className="mx-auto mt-12 w-full max-w-6xl px-4">
        <div className="rounded-xl bg-gradient-to-br from-[#b22222] via-[#ff0000] to-[#006400] p-[1px]">
          <Card className="border-0">
            <CardHeader>
              <div className="flex items-center gap-2">
                <Skeleton className="h-8 w-8 rounded" />
                <div className="flex-1">
                  <Skeleton className="h-8 w-48" />
                </div>
              </div>
              <div className="mt-3 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
              </div>
            </CardHeader>
          </Card>
        </div>
      </div>

      <div className="mx-auto mt-6 flex min-h-0 w-full max-w-6xl flex-1 px-4">
        <div className="grid w-full auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* large card - total feedback (spans 2 cols on lg) */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-baseline gap-3">
                  <Skeleton className="h-14 w-24" />
                  <Skeleton className="h-8 w-32" />
                </div>
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-64" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* medium card - feedback shipped */}
          <div>
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-baseline gap-3">
                  <Skeleton className="h-12 w-20" />
                  <Skeleton className="h-7 w-40" />
                </div>
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-full" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* medium card - total entries */}
          <div>
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-baseline gap-3">
                  <Skeleton className="h-12 w-20" />
                  <Skeleton className="h-7 w-32" />
                </div>
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-full" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* large card - highest arr opportunity (spans 2 cols) */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <Skeleton className="h-14 w-36" />
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-64" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* large card - most referenced account (spans 2 cols) */}
          <div className="lg:col-span-2">
            <Card className="h-full">
              <CardHeader>
                <Skeleton className="h-10 w-56" />
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-48" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>

          {/* medium card - total accounts */}
          <div>
            <Card className="h-full">
              <CardHeader>
                <div className="flex items-baseline gap-3">
                  <Skeleton className="h-12 w-20" />
                  <Skeleton className="h-7 w-32" />
                </div>
                <CardDescription className="mt-2">
                  <Skeleton className="h-4 w-full" />
                </CardDescription>
              </CardHeader>
            </Card>
          </div>
        </div>
      </div>
    </PageWrapper>
  );
}
