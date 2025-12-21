import { MessageSquare } from "lucide-react";
import { Suspense } from "react";

import { getFilteredFeedback } from "@/lib/queries/feedback";

import FeedbackItem from "./feedback-item";

const Skeleton = () => {
  return new Array(5).fill(0).map((_, index) => {
    return (
      <div
        key={index.toString()}
        className="flex flex-1 animate-pulse cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
      >
        <div className="w-full">
          <div className="flex items-center gap-2">
            <div className="size-6 rounded-full bg-neutral-300 dark:bg-neutral-700" />
            <div className="h-4 w-24 rounded-md bg-neutral-300 dark:bg-neutral-700" />
          </div>
          <div className="mt-2 space-y-1">
            <div className="h-3 w-full rounded-md bg-neutral-200 dark:bg-neutral-800" />
            <div className="h-3 w-3/4 rounded-md bg-neutral-200 dark:bg-neutral-800" />
          </div>
        </div>
        <div className="h-3 w-20 rounded-md bg-neutral-200 dark:bg-neutral-800" />
      </div>
    );
  });
};

interface Props {
  requestId: string;
  sort: "arr-asc" | "arr-desc" | "created-asc" | "created-desc" | null;
  severity: string | null;
  q: string;
  fid: string;
}

const FeedbackListUI = async ({ requestId, sort, severity, q, fid }: Props) => {
  // Use fid if it's not empty, otherwise use q if it's not empty, otherwise null
  const searchTerm = fid.trim() ? fid : q.trim() ? q : null;

  // Use the cached query function with all filter parameters
  const feedbackItems = await getFilteredFeedback({
    requestId,
    severity,
    searchTerm,
    sort,
  });

  if (feedbackItems.length === 0) {
    return (
      <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-neutral-800 dark:to-neutral-900 px-12 py-24">
        <MessageSquare className="size-8 text-muted-foreground dark:text-neutral-400" />
        <div className="w-full text-center">
          <p className="font-medium text-muted-foreground dark:text-neutral-300 text-sm">
            No feedback found.
          </p>
        </div>
      </div>
    );
  }

  return feedbackItems.map((fb) => <FeedbackItem key={fb.id} feedback={fb} />);
};

export default function FeedbackList(props: Props) {
  const searchTerm = props.fid.trim()
    ? props.fid
    : props.q.trim()
      ? props.q
      : "none";
  const searchKey = `${props.sort || "none"}-${props.severity || "none"}-${searchTerm}`;

  return (
    <Suspense key={searchKey} fallback={<Skeleton />}>
      <FeedbackListUI {...props} />
    </Suspense>
  );
}
