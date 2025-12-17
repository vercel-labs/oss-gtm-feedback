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
import { getRecentFeedback } from "@/lib/queries/feedback";
import { getRecentRequests } from "@/lib/queries/requests";
import { cn } from "@/lib/utils";

const RecentActivityUI = async () => {
  await connection();

  const [feedbackItems, requests, productAreas] = await Promise.all([
    getRecentFeedback(10),
    getRecentRequests(10),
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
              {feedbackItems.length > 0 ? (
                feedbackItems.map((fb) => (
                  <Link
                    key={fb.id}
                    className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
                    href={`/requests/${fb.request.slug}?fid=${fb.id}`}
                  >
                    <div className="w-full">
                      <div className="flex items-center justify-between gap-6">
                        {fb.account ? (
                          <div className="flex items-center gap-2">
                            <Avatar className="size-6 rounded">
                              <AvatarImage
                                src={fb.account.logo ?? ""}
                                alt={fb.account.name}
                              />
                              <AvatarFallback className="rounded text-xs">
                                {fb.account.name[0].toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <p className="font-medium dark:text-gray-100">
                              {fb.account.name}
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
                              {formatDistanceToNow(new Date(fb.createdAt), {
                                addSuffix: true,
                              })}
                            </p>
                          </TooltipTrigger>
                          <TooltipContent>
                            {format(new Date(fb.createdAt), "MMM d, yyyy")}
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      <p className="mt-2 line-clamp-3 text-sm text-typography-secondary dark:text-gray-400 md:mr-20">
                        {fb.description}
                      </p>
                      <div className="mt-4 flex w-full items-center justify-between">
                        <div className="flex w-max items-center gap-1.5 text-[#525456] dark:text-gray-400">
                          <GalleryVerticalEnd className="size-4 dark:text-gray-400" />
                          <h3 className="flex-wrap font-medium text-xs dark:text-gray-300">
                            {fb.request.title}
                          </h3>
                          <span
                            className={cn(
                              "rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs dark:bg-gray-800 dark:text-gray-300",
                              fb.request.status === "open" &&
                                "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                              fb.request.status === "shipped" &&
                                "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                              fb.request.status === "deprioritized" &&
                                "bg-muted text-muted-foreground dark:bg-gray-800 dark:text-gray-400",
                            )}
                          >
                            {fb.request.status[0].toUpperCase() +
                              fb.request.status.slice(1)}
                          </span>
                        </div>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="flex items-center gap-1 text-muted-foreground text-xs">
                              <UserAvatar
                                align="end"
                                user={fb.user}
                                showTooltip={false}
                                className="inline-flex size-5"
                              />
                              {fb.user.name.split(" ")[0]}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent align="end">
                            {fb.user.name}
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
                      No feedback found.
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
              {requests.length > 0 ? (
                requests.map((r) => (
                  <Link
                    key={r.id}
                    className="flex flex-1 cursor-pointer flex-col items-start justify-between gap-4 p-3 hover:bg-muted dark:hover:bg-sidebar-accent md:flex-row md:gap-24"
                    href={`/requests/${r.slug}`}
                  >
                    <div>
                      <h3 className="flex-wrap font-medium text-sm dark:text-gray-100">
                        {r.title}
                        {r.areaIds &&
                          r.areaIds.length > 0 &&
                          productAreas
                            .filter((productArea) =>
                              r.areaIds.includes(productArea.id),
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
                        {r.description}
                      </p>
                    </div>

                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="flex-none text-muted-foreground text-xs">
                          {formatDistanceToNow(new Date(r.createdAt), {
                            addSuffix: true,
                          })}
                        </p>
                      </TooltipTrigger>
                      <TooltipContent>
                        {format(new Date(r.createdAt), "MMM d, yyyy")}
                      </TooltipContent>
                    </Tooltip>
                  </Link>
                ))
              ) : (
                <div className="m-1.5 flex grow flex-col items-center justify-center gap-3 rounded-lg bg-gradient-to-b from-muted to-background dark:from-gray-800 dark:to-gray-900 px-12 py-24">
                  <MessageSquare className="size-8 text-muted-foreground dark:text-gray-400" />
                  <div className="w-full text-center">
                    <p className="font-medium text-muted-foreground dark:text-gray-300 text-sm">
                      No requests found.
                    </p>
                    <p className="text-balance text-muted-foreground dark:text-gray-400 text-xs">
                      This user hasn't created any requests yet.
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
