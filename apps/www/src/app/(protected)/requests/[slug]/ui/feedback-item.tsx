"use client";

import { track } from "@vercel/analytics";
import { format, formatDistanceToNow } from "date-fns";
import { AlertCircle, ChartNoAxesGantt, Edit, LinkIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { toast } from "sonner";

import { SeverityBadge } from "@/components/severity-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import UserAvatar from "@/components/user-avatar";
import { useAccount } from "@/hooks/use-account";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { FeedbackWithUserAndAccount } from "@feedback/db/types";
import { getCleanDomainLabel, getDomainIcon } from "@/lib/domain-icons";

export default function FeedbackItem({
  feedback,
}: {
  feedback: FeedbackWithUserAndAccount;
}) {
  const { data: session } = useSession();
  const pathname = usePathname();
  const { currentParams, setFeedbackId, setFormState, setModalState } =
    useSharedQueryStates();
  const currentUser = session?.user;
  const { opportunities, loading } = useAccount(feedback.accountId);

  const opportunity = opportunities.find(
    (opp) => opp.id === feedback.opportunityId,
  );

  const handleEditClick = () => {
    setFeedbackId(feedback.id);
    setFormState("edit-feedback");
    setModalState("open");
  };

  const canEdit =
    (currentUser && currentUser.id === feedback.creator) ||
    currentUser?.isAdmin;

  return (
    <div className="p-3">
      <div className="flex items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          {feedback.account ? (
            <Link
              target="_blank"
              href={`/accounts/${feedback.account.id}`}
              className="flex min-w-max items-center gap-2 truncate text-sm dark:text-neutral-100 hover:underline"
            >
              <Avatar className="size-5">
                {feedback.account.logo && (
                  <AvatarImage
                    src={feedback.account.logo}
                    alt={`${feedback.account.name} logo`}
                  />
                )}
                <AvatarFallback className="font-medium text-xs">
                  {feedback.account.name?.charAt(0).toUpperCase() ?? "?"}
                </AvatarFallback>
              </Avatar>
              {feedback.account.name}
            </Link>
          ) : (
            <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
              <AlertCircle className="size-4" />
              <p className="text-sm">No account found</p>
            </div>
          )}
          <div className="flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Badge
                  onClick={async () => {
                    const params = currentParams.toString()
                      ? `?${currentParams.toString()}`
                      : "";
                    const copyUrl = `${window.location.origin}${pathname}${params ? `${params}&fid=${feedback.id}` : `?fid=${feedback.id}`}`;
                    await navigator.clipboard.writeText(copyUrl);
                    track("Share feedback", {
                      feedbackId: feedback.id,
                      accountId: feedback.accountId,
                      requestId: feedback.requestId,
                    });
                    toast.success("Copied to clipboard");
                  }}
                  className="cursor-pointer gap-1.5 rounded-full border border-border dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-1 py-1 font-medium text-neutral-600 dark:text-neutral-300 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700"
                >
                  <LinkIcon className="size-4" />
                </Badge>
              </TooltipTrigger>
              <TooltipContent>Share URL</TooltipContent>
            </Tooltip>
            {canEdit && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Badge
                    onClick={handleEditClick}
                    className="cursor-pointer gap-1.5 rounded-full border border-border dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-1 py-1 font-medium text-neutral-600 dark:text-neutral-300 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700"
                  >
                    <Edit className="size-4" />
                  </Badge>
                </TooltipTrigger>
                <TooltipContent>Edit feedback</TooltipContent>
              </Tooltip>
            )}
          </div>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <p className="flex-none text-muted-foreground dark:text-neutral-400 text-xs">
              {formatDistanceToNow(new Date(feedback.createdAt), {
                addSuffix: true,
              })}
            </p>
          </TooltipTrigger>
          <TooltipContent>
            {format(new Date(feedback.createdAt), "MMM d, yyyy")}
          </TooltipContent>
        </Tooltip>
      </div>
      <p className="mt-2 mb-4 text-sm text-typography-secondary dark:text-neutral-400 md:mr-20">
        {feedback.description}
      </p>
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-1.5 flex-wrap">
          <SeverityBadge
            severity={feedback.severity}
            className="h-[26px] px-2 py-1"
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Badge
                className={
                  !loading && opportunity == null
                    ? "gap-1.5 rounded-lg border border-orange-300 dark:border-orange-600/30 bg-orange-50 dark:bg-orange-600/20 px-2 py-1 font-medium text-orange-700 dark:text-orange-300 text-sm hover:bg-orange-50 dark:hover:bg-orange-600/30"
                    : "gap-1.5 rounded-lg border border-border dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 px-2 py-1 font-medium text-neutral-600 dark:text-neutral-300 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-700"
                }
              >
                <ChartNoAxesGantt className="size-4" />
                <span className="font-medium text-xs">
                  {loading ? (
                    <div className="h-3 w-12 animate-pulse rounded bg-neutral-200 dark:bg-neutral-700" />
                  ) : (
                    new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                      maximumFractionDigits: 0,
                    }).format(opportunity?.arr ?? 0)
                  )}
                </span>
              </Badge>
            </TooltipTrigger>
            <TooltipContent>
              {!loading && opportunity == null
                ? "No Opportunity"
                : "Opportunity ARR"}
            </TooltipContent>
          </Tooltip>
          {feedback.externalLinks.map((rawHref) => {
            const href = /^https?:\/\//i.test(rawHref)
              ? rawHref
              : `https://${rawHref}`;
            const label = getCleanDomainLabel(href);
            const DomainIcon = getDomainIcon(href);
            return (
              <a
                key={href}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-2.5 py-1 font-medium text-typography-secondary dark:text-neutral-300 text-xs hover:bg-neutral-50 dark:hover:bg-neutral-700 hover:text-typography focus:outline-none focus:ring-2 focus:ring-neutral-300 dark:focus:ring-neutral-600"
              >
                {DomainIcon ? (
                  <DomainIcon aria-hidden="true" className="size-3" />
                ) : (
                  <LinkIcon aria-hidden="true" className="size-3" />
                )}
                <span className="max-w-[180px] truncate">{label}</span>
              </a>
            );
          })}
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Link
              href={`/user/${feedback.creator}`}
              className="flex items-center gap-1 text-muted-foreground dark:text-neutral-400 text-xs mt-[3px]"
            >
              <UserAvatar
                align="end"
                user={feedback.user}
                showTooltip={false}
                className="inline-flex size-5"
              />
              {feedback.user.name.split(" ")[0]}
            </Link>
          </TooltipTrigger>
          <TooltipContent align="end">{feedback.user.name}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
