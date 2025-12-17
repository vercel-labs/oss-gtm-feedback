import { formatDistanceToNow } from "date-fns";
import { and, arrayContains, eq, ilike, or } from "drizzle-orm";
import { GalleryVerticalEnd } from "lucide-react";
import Link from "next/link";
import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";

import { ProductAreaPill } from "@/components/area-pill";
import { SeverityBadge } from "@/components/severity-badge";
import { db } from "@feedback/db";
import type { requestStatusEnum } from "@feedback/db/schema";
import { requests } from "@feedback/db/schema";
import type { Severity } from "@feedback/db/types";
import { formatARR } from "@/lib/format";
import { getAllAreas } from "@/lib/queries/areas";
import { getRequestArr } from "@/lib/queries/arr";

import { loadSearchParams } from "../search-params";
import { statusIcons } from "@/lib/constants";

const Skeleton = () => {
  return new Array(10).fill(0).map((_, index) => {
    return (
      <div
        key={index.toString()}
        className="flex flex-1 animate-pulse cursor-pointer items-center justify-between gap-24 p-3 hover:bg-muted"
      >
        <div className="w-full">
          <div className="h-4 w-1/2 rounded-md bg-neutral-300 dark:bg-neutral-700 sm:w-56" />
          <div className="space-y-0.5">
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-28 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-48 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-32 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <div className="h-3 w-48 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-28 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-32 rounded-md bg-neutral-200 dark:bg-neutral-800" />
              <div className="h-3 w-24 rounded-md bg-neutral-200 dark:bg-neutral-800" />
            </div>
          </div>
        </div>
      </div>
    );
  });
};

interface Props {
  area: string | null;
  status: string | null;
  sort:
    | "arr-asc"
    | "arr-desc"
    | "created-asc"
    | "created-desc"
    | "updated-asc"
    | "updated-desc"
    | "feedback-asc"
    | "feedback-desc"
    | "smart-desc"
    | null;
  severity: string | null;
  q: string;
}

const RequestListUI = async ({ status, area, sort, severity, q }: Props) => {
  const normalizedSearch = q.toLowerCase();
  const productAreas = await getAllAreas();

  const areaRequests = await db.query.requests.findMany({
    where: and(
      ...(status
        ? [
            eq(
              requests.status,
              status as (typeof requestStatusEnum.enumValues)[number],
            ),
          ]
        : []),
      ...(area ? [arrayContains(requests.areaIds, [area])] : []),
      ...(normalizedSearch
        ? [
            or(
              ilike(requests.title, `%${normalizedSearch}%`),
              ilike(requests.description, `%${normalizedSearch}%`),
            ),
          ]
        : []),
    ),
    // Apply orderBy if created/updated sort is specified (regardless of severity filter)
    ...(sort === "created-asc" ||
    sort === "created-desc" ||
    sort === "updated-asc" ||
    sort === "updated-desc"
      ? {
          orderBy: (reqs, { asc, desc }) => [
            sort === "created-asc"
              ? asc(reqs.createdAt)
              : sort === "created-desc"
                ? desc(reqs.createdAt)
                : sort === "updated-asc"
                  ? asc(reqs.updatedAt)
                  : sort === "updated-desc"
                    ? desc(reqs.updatedAt)
                    : desc(reqs.createdAt), // fallback
          ],
        }
      : {}),
    columns: {
      id: true,
      slug: true,
      title: true,
      description: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      areaIds: true,
    },
    with: {
      feedback: {
        columns: {
          id: true,
          severity: true,
        },
      },
    },
  });

  if (areaRequests.length === 0) {
    return (
      <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-neutral-800 dark:to-neutral-900 px-12 py-24">
        <GalleryVerticalEnd className="size-8 text-muted-foreground dark:text-neutral-400" />
        <div className="w-full text-center">
          <p className="font-medium text-muted-foreground dark:text-neutral-300 text-sm">
            No requests to show.
          </p>
          <p className="text-balance text-muted-foreground dark:text-neutral-400 text-xs">
            Try a different search or filter to find what you're looking for.
          </p>
        </div>
      </div>
    );
  }

  // Filter by severity and calculate severity counts
  let filteredRequests = areaRequests;
  if (severity) {
    filteredRequests = areaRequests
      .map((r) => ({
        ...r,
        severityCount: r.feedback.filter((fb) => fb.severity === severity)
          .length,
      }))
      .filter((r) => r.severityCount > 0);
  }

  const requestsWithArr = await Promise.all(
    filteredRequests.map((r) =>
      getRequestArr(r.id).then((arrValue) => ({
        ...r,
        arr: arrValue,
        feedbackCount: r.feedback.length,
        severityCount: "severityCount" in r ? r.severityCount : undefined,
      })),
    ),
  );

  // Sort by ARR, feedback, or smart sort if specified (regardless of severity filter)
  const sortedRequests =
    sort === "arr-asc" ||
    sort === "arr-desc" ||
    sort === "feedback-asc" ||
    sort === "feedback-desc" ||
    sort === "smart-desc"
      ? [...requestsWithArr].sort((a, b) => {
          if (sort === "arr-asc") {
            return a.arr - b.arr;
          } else if (sort === "arr-desc") {
            return b.arr - a.arr;
          } else if (sort === "feedback-asc") {
            return a.feedbackCount - b.feedbackCount;
          } else if (sort === "feedback-desc") {
            return b.feedbackCount - a.feedbackCount;
          } else if (sort === "smart-desc") {
            // Smart Sort: Primary ARR (desc), Secondary Feedback (desc), Tertiary UpdatedAt (desc)
            return (
              b.arr - a.arr ||
              b.feedbackCount - a.feedbackCount ||
              new Date(b.updatedAt || b.createdAt).getTime() -
                new Date(a.updatedAt || a.createdAt).getTime()
            );
          }
          return 0;
        })
      : requestsWithArr;

  return sortedRequests.map((item) => (
    <Link
      key={item.id}
      className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
      href={`/requests/${item.slug}`}
    >
      <div>
        <h3 className="flex-wrap font-medium text-sm dark:text-neutral-100">
          {statusIcons[item.status]}
          {item.title}{" "}
          <span className="ml-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground dark:bg-neutral-800 dark:text-neutral-300 text-xs">
            {formatARR(item.arr)}
          </span>
          <span className="ml-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground dark:bg-neutral-800 dark:text-neutral-300 text-xs">
            {item.feedbackCount} feedback
          </span>
          {typeof item.severityCount === "number" && item.severityCount > 0 && (
            <SeverityBadge severity={severity as Severity} className="ml-1">
              {item.severityCount} feedback
            </SeverityBadge>
          )}
          {item.areaIds &&
            item.areaIds.length > 0 &&
            productAreas
              .filter((productArea) => item.areaIds.includes(productArea.id))
              .map((itemArea) => (
                <ProductAreaPill
                  key={itemArea.id}
                  area={itemArea}
                  size="sm"
                  className="ml-1 h-[18px] rounded-md"
                  isLink={false}
                />
              ))}
        </h3>
        <p className="line-clamp-3 text-muted-foreground dark:text-neutral-400 text-xs">
          {item.description}
        </p>
      </div>
      {(sort === "updated-asc" || sort === "updated-desc") && item.updatedAt ? (
        <p className="flex-none text-muted-foreground text-xs">
          Updated {formatDistanceToNow(item.updatedAt, { addSuffix: true })}
        </p>
      ) : item.createdAt ? (
        <p className="flex-none text-muted-foreground text-xs">
          {formatDistanceToNow(item.createdAt, { addSuffix: true })}
        </p>
      ) : null}
    </Link>
  ));
};

export default async function RequestList(props: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<Skeleton />}>
      <RequestListWithParams searchParams={props.searchParams} />
    </Suspense>
  );
}

async function RequestListWithParams(props: {
  searchParams: Promise<SearchParams>;
}) {
  const possibleParams = await loadSearchParams(props.searchParams);
  return <RequestListUI {...possibleParams} />;
}
