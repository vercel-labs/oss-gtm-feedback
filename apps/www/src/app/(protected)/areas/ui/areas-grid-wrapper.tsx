import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";

import { getAllAreas } from "@/lib/queries/areas";
import { getAreaArr } from "@/lib/queries/arr";
import { getFeedback } from "@/lib/queries/feedback";
import { getRequestsByArea } from "@/lib/queries/requests";

import { loadSearchParams } from "../search-params";
import AreasGrid from "./areas-grid";

interface Props {
  q: string;
  sort?: string | null;
}

const Skeleton = () => {
  const skeletonItems = Array.from({ length: 6 }, (_, i) => `skeleton-${i}`);

  return (
    <div className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3">
      {skeletonItems.map((key) => (
        <div
          key={key}
          className="gap-0 rounded-lg border bg-[#fafafa] dark:bg-neutral-900 p-0"
        >
          <div className="gap-1 space-y-2 p-3">
            <div className="h-5 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
            <div className="space-y-1">
              <div className="h-3 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
              <div className="h-3 w-3/4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
            </div>
          </div>
          <div className="space-y-4 rounded-xl border-neutral-100 dark:border-neutral-800 border-t bg-card px-3 py-4 shadow-[0_-8px_8px_-8px_rgba(0,0,0,0.06)] dark:shadow-none">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <div className="size-4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-3 w-20 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
              <div className="flex items-center gap-2">
                <div className="size-4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-3 w-16 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
              <div className="flex items-center gap-2">
                <div className="size-4 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
                <div className="h-3 w-24 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
              </div>
            </div>
            <div className="h-8 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
      ))}
    </div>
  );
};

const AreasGridWrapperUI = async ({ q, sort }: Props) => {
  const areas = await getAllAreas(q);

  const areasWithMetrics = await Promise.all(
    areas.map(async (area) => {
      const requestItems = await getRequestsByArea(area.id);
      const requestIds = requestItems.map((r) => r.id);

      const feedbackItems = await Promise.all(
        requestIds.map((id) => getFeedback(id)),
      );
      const totalFeedback = feedbackItems.flat().length;

      const areaArr = await getAreaArr(area.id);

      return {
        ...area,
        requests: requestItems.length,
        feedback: totalFeedback,
        arr: areaArr,
      };
    }),
  );

  // Apply sorting based on the sort parameter
  const sortedAreas = [...areasWithMetrics];
  if (sort) {
    switch (sort) {
      case "requests-desc":
        sortedAreas.sort((a, b) => b.requests - a.requests);
        break;
      case "requests-asc":
        sortedAreas.sort((a, b) => a.requests - b.requests);
        break;
      case "feedback-desc":
        sortedAreas.sort((a, b) => b.feedback - a.feedback);
        break;
      case "feedback-asc":
        sortedAreas.sort((a, b) => a.feedback - b.feedback);
        break;
      case "arr-desc":
        sortedAreas.sort((a, b) => b.arr - a.arr);
        break;
      case "arr-asc":
        sortedAreas.sort((a, b) => a.arr - b.arr);
        break;
      default:
        break;
    }
  } else {
    // Default sort by requests count descending
    sortedAreas.sort((a, b) => b.requests - a.requests);
  }

  return <AreasGrid areas={sortedAreas} />;
};

export default async function AreasGridWrapper(props: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<Skeleton />}>
      <AreasGridWrapperWithParams searchParams={props.searchParams} />
    </Suspense>
  );
}

async function AreasGridWrapperWithParams(props: {
  searchParams: Promise<SearchParams>;
}) {
  const possibleParams = await loadSearchParams(props.searchParams);
  return <AreasGridWrapperUI {...possibleParams} />;
}
