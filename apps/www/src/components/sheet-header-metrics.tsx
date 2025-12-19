"use client";

import { Blend, ChartNoAxesGantt, Component, Edit2 } from "lucide-react";
import Link from "next/link";
import { useSession } from "next-auth/react";

import { FollowButton, FollowerCountBadge } from "@/components/follow-toggle";
import { LinearBadge } from "@/components/linear-badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useRequest } from "@/hooks/use-request";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { Feedback, ProductArea, User } from "@feedback/db/types";
import { cn } from "@/lib/utils";

import { Badge } from "./ui/badge";
import UserAvatar from "./user-avatar";

export function SheetHeaderMetrics({
  user,
  areas,
  feedbackItems,
  requestId,
  openOppArr,
  isInSheet = false,
}: {
  user: User | undefined;
  areas: ProductArea[];
  feedbackItems: Feedback[];
  requestId: string;
  openOppArr: number;
  isInSheet?: boolean;
}) {
  const { setModalState, setFormState, setRequestId } = useSharedQueryStates();
  const { request, mutate } = useRequest(requestId);
  const { data: session } = useSession();

  const canEdit =
    session?.user &&
    (session.user.id === request?.creator || session.user.isAdmin);

  const handleEdit = () => {
    setRequestId(requestId);
    setFormState("edit-request");
    setModalState("open");
  };

  const formatCurrency = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(value);

  return (
    <div className="space-y-3">
      <div
        className={`flex flex-wrap items-center gap-2 ${!isInSheet ? "justify-center" : ""}`}
      >
        {user && (
          <Link href={`/user/${user.id}`}>
            <UserAvatar user={user} className="size-6" />
          </Link>
        )}
        {areas.length === 1 ? (
          <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
            <Component className="size-4" />
            <span className="font-medium text-xs">{areas[0].name}</span>
          </Badge>
        ) : (
          <Tooltip>
            <TooltipTrigger>
              <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
                <Component className="size-4" />
                <span className="font-medium text-xs">
                  {areas.length} {areas.length === 1 ? "area" : "areas"}
                </span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent side="bottom">
              <p>{areas.map((area) => area.name).join(", ")}</p>
            </TooltipContent>
          </Tooltip>
        )}

        <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
          <Blend className="size-4" />
          <span className="font-medium text-xs">
            {feedbackItems.length} feedback
          </span>
        </Badge>

        <Tooltip>
          <TooltipTrigger>
            <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
              <ChartNoAxesGantt className="size-4" />
              <span className="font-medium text-xs">
                {formatCurrency(openOppArr)}
              </span>
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="bottom">
            <p>Total Opportunity ARR</p>
          </TooltipContent>
        </Tooltip>

        <FollowerCountBadge request={request} />
      </div>

      <div
        className={cn("flex flex-wrap items-center gap-2", {
          "justify-center": !isInSheet,
        })}
      >
        <FollowButton request={request} onChange={() => mutate()} />

        <LinearBadge linearUrl={request?.linearUrl} requestId={requestId} />

        {canEdit && (
          <Badge
            onClick={handleEdit}
            className="cursor-pointer gap-1.5 rounded-full border border-neutral-300 dark:border-neutral-600 border-dashed bg-transparent dark:bg-transparent px-3 py-2 font-medium text-neutral-600 dark:text-neutral-300 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800/50"
          >
            <Edit2 className="size-4" />
            <span className="font-medium text-xs">Edit</span>
          </Badge>
        )}
      </div>
    </div>
  );
}
