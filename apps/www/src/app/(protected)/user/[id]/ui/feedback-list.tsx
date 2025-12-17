"use client";

import { format } from "date-fns";
import { MessageSquare } from "lucide-react";
import Link from "next/link";

import { Card, CardContent } from "@/components/ui/card";
import type { FeedbackItem } from "@feedback/db/types";
import { cn } from "@/lib/utils";
import { statusIcons } from "@/lib/constants";

interface FeedbackListProps {
  feedback: FeedbackItem[];
}

export function FeedbackList({ feedback }: FeedbackListProps) {
  if (feedback.length === 0) {
    return (
      <Card className="overflow-hidden p-0">
        <CardContent className="flex-1 divide-y overflow-y-auto p-0">
          <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-neutral-800 dark:to-neutral-900 px-12 py-24">
            <MessageSquare className="size-8 text-muted-foreground dark:text-neutral-400" />
            <div className="w-full text-center">
              <p className="font-medium text-muted-foreground dark:text-neutral-300 text-sm">
                No feedback found.
              </p>
              <p className="text-balance text-muted-foreground dark:text-neutral-400 text-xs">
                This user hasn't created any feedback yet.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="overflow-hidden p-0">
      <CardContent className="flex-1 divide-y overflow-y-auto p-0">
        {feedback.map((f) => (
          <Link
            key={f.id}
            className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
            href={`/requests/${f.slug}`}
          >
            <div>
              <h3 className="flex-wrap font-medium text-sm dark:text-neutral-100">
                {statusIcons[f.status]}
                {f.title}
                <span
                  className={cn(
                    "ml-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs dark:bg-neutral-800 dark:text-neutral-300",
                    f.status === "open" &&
                      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                    f.status === "shipped" &&
                      "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                    f.status === "deprioritized" &&
                      "bg-muted text-muted-foreground dark:bg-neutral-800 dark:text-neutral-400",
                  )}
                >
                  {f.status[0].toUpperCase() + f.status.slice(1)}
                </span>
              </h3>
              <p className="line-clamp-3 text-muted-foreground dark:text-neutral-400 text-xs">
                {f.description}
              </p>
            </div>
            {f.createdAt && (
              <p className="flex-none text-muted-foreground dark:text-neutral-400 text-xs">
                {format(new Date(f.createdAt), "MMM d, yyyy")}
              </p>
            )}
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
