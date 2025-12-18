import { format, formatDistanceToNow } from "date-fns";
import {
  AlertCircle,
  Blend,
  GalleryVerticalEnd,
  MessageSquare,
} from "lucide-react";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { ProductAreaPill } from "@/components/area-pill";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import UserAvatar from "@/components/user-avatar";
import { getAllAreas } from "@/lib/queries/areas";
import { getRecentEntries } from "@/lib/queries/entries";
import { getRecentFeedback } from "@/lib/queries/feedback";
import { cn } from "@/lib/utils";

const RecentActivityUI = async () => {
  await connection();

  const [entries, feedback, productAreas] = await Promise.all([
    getRecentEntries(10),
    getRecentFeedback(10),
    getAllAreas(),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center py-2 text-typography-secondary dark:text-gray-300">
          <Blend className="size-4 dark:text-gray-300" />
          <p className="ml-2 font-medium text-lg dark:text-gray-100">
            Feedback
          </p>
        </div>
        <div>
          <Card className="overflow-hidden p-0">
            <CardContent className="flex-1 divide-y overflow-y-auto p-0">
              {entries.length > 0 ? (
                entries.map((entry) => (
                  <Link
                    key={entry.id}
                    className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
                    href={`/requests/${entry.feedback.slug}?eid=${entry.id}`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-6">
                        {entry.account ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="size-6 rounded">
                              <AvatarImage
                                src={entry.account.logo ?? ""}
                                alt={entry.account.name}
                              />
                              <AvatarFallback className="rounded text-xs">
                                {entry.account.name[0].toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <p className="font-medium dark:text-gray-100">
                              {entry.account.name}
                            </p>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                            <AlertCircle className="size-4" />
                            <p className="text-sm">No account found</p>
                          </div>
                        )}
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <p className="flex-none text-muted-foreground text-xs">
                              {formatDistanceToNow(new Date(entry.createdAt), {
                                addSuffix: true,
                              })}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            {format(new Date(entry.createdAt), "MMM d, yyyy")}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm text-typography-secondary dark:text-gray-400 md:mr-20">
                        {entry.description}
                      </p>
                      <div className="mt-4 flex w-full items-center justify-between">
                        <div className="flex w-max items-center gap-1.5 text-[#525456] dark:text-gray-400">
                          <GalleryVerticalEnd className="size-4 dark:text-gray-400" />
                          <h3 className="flex-wrap font-medium text-xs dark:text-gray-300">
                            {entry.feedback.title}
                          </h3>
                          <span
                            className={cn(
                              "rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs dark:bg-gray-800 dark:text-gray-300",
                              entry.feedback.status === "open" &&
                                "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                              entry.feedback.status === "shipped" &&
                                "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                              entry.feedback.status === "deprioritized" &&
                                "bg-muted text-muted-foreground dark:bg-gray-800 dark:text-gray-400",
                            )}
                          >
                            {entry.feedback.status[0].toUpperCase() +
                              entry.feedback.status.slice(1)}
                          </span>
                        </div>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center gap-1 text-muted-foreground text-xs">
                              <UserAvatar
                                align="end"
                                user={entry.user}
                                showTooltip={false}
                                className="inline-flex size-5"
                              />
                              {entry.user.name.split(" ")[0]}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent align="end">
                            {entry.user.name}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                    </div>
                  </Link>
                ))
              ) : (
                <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-gray-800 dark:to-gray-900 px-12 py-24">
                  <MessageSquare className="size-8 text-muted-foreground dark:text-gray-400" />
                  <div className="w-full text-center">
                    <p className="font-medium text-muted-foreground dark:text-gray-300 text-sm">
                      No entries found.
                    </p>
                    <p className="text-balance text-muted-foreground dark:text-gray-400 text-xs">
                      This user hasn't created any entries yet.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      <div>
        <div className="flex items-center py-2 text-typography-secondary dark:text-gray-300">
          <GalleryVerticalEnd className="size-4 dark:text-gray-300" />
          <p className="ml-2 font-medium text-lg dark:text-gray-100">
            Requests
          </p>
        </div>
        <div>
          <Card className="overflow-hidden p-0">
            <CardContent className="flex-1 divide-y overflow-y-auto p-0">
              {feedback.length > 0 ? (
                feedback.map((f) => (
                  <Link
                    key={f.id}
                    className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
                    href={`/requests/${f.slug}`}
                  >
                    <div>
                      <h3 className="flex-wrap font-medium text-sm dark:text-gray-100">
                        {f.title}
                        {f.areaIds &&
                          f.areaIds.length > 0 &&
                          productAreas
                            .filter((productArea) =>
                              f.areaIds.includes(productArea.id),
                            )
                            .map((area) => (
                              <ProductAreaPill
                                key={area.id}
                                area={area}
                                size="sm"
                                className="ml-1 h-[18px] rounded-md"
                                isLink={false}
                              />
                            ))}
                      </h3>
                      <p className="line-clamp-3 text-muted-foreground dark:text-gray-400 text-xs">
                        {f.description}
                      </p>
                    </div>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="flex-none text-muted-foreground text-xs">
                          {formatDistanceToNow(new Date(f.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </TooltipTrigger>
                      <TooltipContent>
                        {format(new Date(f.createdAt), "MMM d, yyyy")}
                      </TooltipContent>
                    </Tooltip>
                  </Link>
                ))
              ) : (
                <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-gray-800 dark:to-gray-900 px-12 py-24">
                  <MessageSquare className="size-8 text-muted-foreground dark:text-gray-400" />
                  <div className="w-full text-center">
                    <p className="font-medium text-muted-foreground dark:text-gray-300 text-sm">
                      No feedback found.
                    </p>
                    <p className="text-balance text-muted-foreground dark:text-gray-400 text-xs">
                      This user hasn't created any feedback yet.
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default function RecentActivity() {
  return (
    <Suspense fallback={null}>
      <RecentActivityUI />
    </Suspense>
  );
}
