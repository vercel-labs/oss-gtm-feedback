"use client";

import { format } from "date-fns";
import { GalleryVerticalEnd, MessageSquare } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Card, CardContent } from "@/components/ui/card";
import type { EntryWithFeedbackAndAccount } from "@feedback/db/types";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";

interface EntriesListProps {
  entries: EntryWithFeedbackAndAccount[];
}

export function EntriesList({ entries }: EntriesListProps) {
  const _router = useRouter();

  if (entries.length === 0) {
    return (
      <Card className="overflow-hidden p-0">
        <CardContent className="flex-1 divide-y overflow-y-auto p-0">
          <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-neutral-800 dark:to-neutral-900 px-12 py-24">
            <MessageSquare className="size-8 text-muted-foreground dark:text-neutral-400" />
            <div className="w-full text-center">
              <p className="font-medium text-muted-foreground dark:text-neutral-300 text-sm">
                No entries found.
              </p>
              <p className="text-balance text-muted-foreground dark:text-neutral-400 text-xs">
                This user hasn't created any entries yet.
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
        {entries.map((entry) => (
          <Link
            key={entry.id}
            className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
            href={`/requests/${entry.feedback.slug}?eid=${entry.id}`}
          >
            <div>
              <div className="flex items-center gap-2">
                {entry.account.logo ? (
                  <Image
                    unoptimized
                    width={24}
                    height={24}
                    src={entry.account.logo ?? ""}
                    alt={entry.account.name}
                    className="rounded dark:bg-neutral-800"
                  />
                ) : (
                  <Avatar className="size-6 rounded">
                    <AvatarFallback className="font-medium text-xs">
                      {entry.account.name?.charAt(0).toUpperCase() ?? "?"}
                    </AvatarFallback>
                  </Avatar>
                )}
                <p className="font-medium dark:text-neutral-100">
                  {entry.account.name}
                </p>
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-typography-secondary dark:text-neutral-400">
                {entry.description}
              </p>

              <div className="group mt-4 flex w-max items-center gap-1.5 text-[#525456] dark:text-neutral-400">
                <GalleryVerticalEnd className="size-4" />
                <h3 className="flex-wrap font-medium text-xs group-hover:underline">
                  {entry.feedback.title}
                </h3>
                <span
                  className={cn(
                    "rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs dark:bg-neutral-800 dark:text-neutral-300",
                    entry.feedback.status === "open" &&
                      "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                    entry.feedback.status === "shipped" &&
                      "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                    entry.feedback.status === "deprioritized" &&
                      "bg-muted text-muted-foreground dark:bg-neutral-800 dark:text-neutral-400",
                  )}
                >
                  {entry.feedback.status[0].toUpperCase() +
                    entry.feedback.status.slice(1)}
                </span>
              </div>
            </div>
            {entry.createdAt && (
              <p className="flex-none text-muted-foreground dark:text-neutral-400 text-xs">
                {format(new Date(entry.createdAt), "MMM d, yyyy")}
              </p>
            )}
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}
