import PageWrapper from "@/components/page-wrapper";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <Skeleton className="mx-auto size-[75px] rounded-lg bg-neutral-300 dark:bg-neutral-700" />
        <Skeleton className="mx-auto h-[60px] w-1/2 bg-neutral-300 dark:bg-neutral-700" />
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {new Array(5).fill(0).map((_, index) => (
            <Skeleton
              key={index.toString()}
              className="h-7 w-[100px] rounded-full bg-neutral-300 dark:bg-neutral-800"
            />
          ))}
        </div>
      </div>
    </PageWrapper>
  );
}
