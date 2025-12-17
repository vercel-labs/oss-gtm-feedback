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
import { useFeedback } from "@/hooks/use-feedback";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { Entry, ProductArea, User } from "@feedback/db/types";
import { cn } from "@/lib/utils";

import { Badge } from "./ui/badge";
import UserAvatar from "./user-avatar";

export function SheetHeaderMetrics({
  user,
  areas,
  entries,
  feedbackId,
  openOppArr,
  isInSheet = false,
}: {
  user: User | undefined;
  areas: ProductArea[];
  entries: Entry[];
  feedbackId: string;
  openOppArr: number;
  isInSheet?: boolean;
}) {
  const { setModalState, setFormState, setFeedbackId } = useSharedQueryStates();
  const { feedback, mutate } = useFeedback(feedbackId);
  const { data: session } = useSession();

  const canEdit =
    session?.user &&
    (session.user.id === feedback?.creator || session.user.isAdmin);

  const handleEdit = () => {
    setFeedbackId(feedbackId);
    setFormState("edit-feedback");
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
            {entries.length} {entries.length === 1 ? "entry" : "entries"}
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

        <FollowerCountBadge feedback={feedback} />
      </div>

      <div
        className={cn("flex flex-wrap items-center gap-2", {
          "justify-center": !isInSheet,
        })}
      >
        <FollowButton feedback={feedback} onChange={() => mutate()} />

        <LinearBadge linearUrl={feedback?.linearUrl} feedbackId={feedbackId} />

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
