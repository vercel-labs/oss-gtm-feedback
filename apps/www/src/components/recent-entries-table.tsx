import { format } from "date-fns";
import Image from "next/image";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Entry } from "@feedback/db/types";
import { formatARR } from "@/lib/format";
import { getAreasForFeedback } from "@/lib/queries/areas";
import { getEntryArr } from "@/lib/queries/arr";
import { getRecentEntries } from "@/lib/queries/entries";
import { getFeedbackItemBySlugOrId } from "@/lib/queries/feedback";
import { getSfdcAccountById } from "@/lib/queries/sfdc";
import { getUserById } from "@/lib/queries/users";
import { cn } from "@/lib/utils";

async function EntryItem({ entry }: { entry: Entry }) {
  const [feedback, account, user] = await Promise.all([
    getFeedbackItemBySlugOrId({ id: entry.feedbackId }),
    getSfdcAccountById(entry.accountId),
    getUserById(entry.creator),
  ]);

  if (!account || !feedback || !user) {
    return null;
  }

  const [areas, entryArr] = await Promise.all([
    getAreasForFeedback(feedback.areaIds),
    getEntryArr(entry.id),
  ]);

  return (
    <li
      className={cn("border-l-4 px-4 py-3", {
        "border-l-red-500": entry.severity === "high",
        "border-l-orange-400": entry.severity === "medium",
        "border-l-green-400": entry.severity === "low",
      })}
    >
      <div className="flex items-center justify-between">
        <div className="text-muted-foreground">
          {account && (
            <Link
              href={`/accounts/${account.id}`}
              className="inline-flex items-center gap-2 text-sm hover:underline"
            >
              <Avatar className="size-5">
                {account.logo && (
                  <AvatarImage
                    src={account.logo}
                    alt={`${account.name} logo`}
                  />
                )}
                <AvatarFallback className="font-medium text-xs">
                  {account.name?.charAt(0).toUpperCase() ?? "?"}
                </AvatarFallback>
              </Avatar>
              {account.name}
              {" • "}
              {formatARR(entryArr)}
            </Link>
          )}
        </div>
        <div className="text-right text-muted-foreground text-xs">
          {entry.createdAt
            ? format(new Date(entry.createdAt), "MMM d, yyyy")
            : "N/A"}
        </div>
      </div>

      <Link
        href={`/requests/${feedback.slug}`}
        className="block py-1 font-bold text-lg"
      >
        {feedback.title}
      </Link>

      <p className="py-2 text-muted-foreground text-xs">{entry.description}</p>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {feedback.areaIds && (
          <ul className="flex flex-wrap gap-2">
            <span className="sr-only">Product Areas</span>
            {areas.map((area) => (
              <li
                key={area.id}
                className="rounded-full bg-muted px-2 py-1 text-muted-foreground text-xs"
              >
                {area.name}
              </li>
            ))}
          </ul>
        )}

        <Link
          href={`/user/${user.id}`}
          className="flex items-center gap-1 text-muted-foreground text-sm hover:underline"
        >
          {user.avatar != null && (
            <Image
              className="inline-block rounded-full"
              src={user.avatar}
              alt="user avatar"
              width={15}
              height={15}
            />
          )}
          {user.name}
        </Link>
      </div>
    </li>
  );
}

export async function RecentEntriesTable() {
  const entries = await getRecentEntries();

  if (!entries) return null;

  return (
    <ul className="divide-y text-base">
      {entries.map((entry) => (
        <EntryItem entry={entry} key={entry.id || `entry-${Math.random()}`} />
      ))}
    </ul>
  );
}

export function RecentEntriesTableSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-1">
      {/* Repeat 5 times to simulate loading rows */}
      {[1, 2, 3, 4, 5].map((v) => (
        <span
          key={v}
          className="h-30 border-b border-b-black/20 border-l-4 border-l-black/50 bg-black/5"
        ></span>
      ))}
    </div>
  );
}
