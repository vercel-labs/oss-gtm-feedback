import { formatDistanceToNow } from "date-fns";
import { and, arrayContains, eq, ilike, or } from "drizzle-orm";
import { GalleryVerticalEnd } from "lucide-react";
import Link from "next/link";
import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";

import { ProductAreaPill } from "@/components/area-pill";
import { SeverityBadge } from "@/components/severity-badge";
import { db } from "@feedback/db";
import type { feedbackStatusEnum } from "@feedback/db/schema";
import { feedback } from "@feedback/db/schema";
import type { Severity } from "@feedback/db/types";
import { formatARR } from "@/lib/format";
import { getAllAreas } from "@/lib/queries/areas";
import { getFeedbackArr } from "@/lib/queries/arr";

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
    | "entries-asc"
    | "entries-desc"
    | "smart-desc"
    | null;
  severity: string | null;
  q: string;
}

const FeedbackListUI = async ({ status, area, sort, severity, q }: Props) => {
  const normalizedSearch = q.toLowerCase();
  const productAreas = await getAllAreas();

  const areaFeedbackItems = await db.query.feedback.findMany({
    where: and(
      ...(status
        ? [
            eq(
              feedback.status,
              status as (typeof feedbackStatusEnum.enumValues)[number],
            ),
          ]
        : []),
      ...(area ? [arrayContains(feedback.areaIds, [area])] : []),
      ...(normalizedSearch
        ? [
            or(
              ilike(feedback.title, `%${normalizedSearch}%`),
              ilike(feedback.description, `%${normalizedSearch}%`),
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
          orderBy: (feedback, { asc, desc }) => [
            sort === "created-asc"
              ? asc(feedback.createdAt)
              : sort === "created-desc"
                ? desc(feedback.createdAt)
                : sort === "updated-asc"
                  ? asc(feedback.updatedAt)
                  : sort === "updated-desc"
                    ? desc(feedback.updatedAt)
                    : desc(feedback.createdAt), // fallback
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
      entries: {
        columns: {
          id: true,
          severity: true,
        },
      },
    },
  });

  if (areaFeedbackItems.length === 0) {
    return (
      <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-neutral-800 dark:to-neutral-900 px-12 py-24">
        <GalleryVerticalEnd className="size-8 text-muted-foreground dark:text-neutral-400" />
        <div className="w-full text-center">
          <p className="font-medium text-muted-foreground dark:text-neutral-300 text-sm">
            No feedback to show.
          </p>
          <p className="text-balance text-muted-foreground dark:text-neutral-400 text-xs">
            Try a different search or filter to find what you're looking for.
          </p>
        </div>
      </div>
    );
  }

  // Filter by severity and calculate severity counts
  let filteredFeedback = areaFeedbackItems;
  if (severity) {
    filteredFeedback = areaFeedbackItems
      .map((f) => ({
        ...f,
        severityCount: f.entries.filter((entry) => entry.severity === severity)
          .length,
      }))
      .filter((f) => f.severityCount > 0);
  }

  const feedbackWithArr = await Promise.all(
    filteredFeedback.map((f) =>
      getFeedbackArr(f.id).then((arrValue) => ({
        ...f,
        arr: arrValue,
        entryCount: f.entries.length,
        severityCount: "severityCount" in f ? f.severityCount : undefined,
      })),
    ),
  );

  // Sort by ARR, entries, or smart sort if specified (regardless of severity filter)
  const sortedFeedback =
    sort === "arr-asc" ||
    sort === "arr-desc" ||
    sort === "entries-asc" ||
    sort === "entries-desc" ||
    sort === "smart-desc"
      ? [...feedbackWithArr].sort((a, b) => {
          if (sort === "arr-asc") {
            return a.arr - b.arr;
          } else if (sort === "arr-desc") {
            return b.arr - a.arr;
          } else if (sort === "entries-asc") {
            return a.entryCount - b.entryCount;
          } else if (sort === "entries-desc") {
            return b.entryCount - a.entryCount;
          } else if (sort === "smart-desc") {
            // Smart Sort: Primary ARR (desc), Secondary Entries (desc), Tertiary UpdatedAt (desc)
            return (
              b.arr - a.arr ||
              b.entryCount - a.entryCount ||
              new Date(b.updatedAt || b.createdAt).getTime() -
                new Date(a.updatedAt || a.createdAt).getTime()
            );
          }
          return 0;
        })
      : feedbackWithArr;

  return sortedFeedback.map((item) => (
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
            {item.entryCount} {item.entryCount === 1 ? "entry" : "entries"}
          </span>
          {typeof item.severityCount === "number" && item.severityCount > 0 && (
            <SeverityBadge severity={severity as Severity} className="ml-1">
              {item.severityCount}{" "}
              {item.severityCount === 1 ? "entry" : "entries"}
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

export default async function FeedbackList(props: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <Suspense fallback={<Skeleton />}>
      <FeedbackListWithParams searchParams={props.searchParams} />
    </Suspense>
  );
}

async function FeedbackListWithParams(props: {
  searchParams: Promise<SearchParams>;
}) {
  const possibleParams = await loadSearchParams(props.searchParams);
  return <FeedbackListUI {...possibleParams} />;
}
