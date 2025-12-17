import { ChartNoAxesGantt, EditIcon, LinkIcon, ShareIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import React from "react";
import { toast } from "sonner";

import { SeverityBadge } from "@/components/severity-badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAccount } from "@/hooks/use-account";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { EntryWithUser } from "@feedback/db/types";
import { getCleanDomainLabel, getDomainIcon } from "@/lib/domain-icons";

export default React.memo(function EntryCard({
  entry,
  onClose,
}: {
  entry: EntryWithUser;
  onClose?: () => void;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const currentUser = session?.user;

  const pathname = usePathname();
  const { currentParams, setModalState, setFormState, setEntryId } =
    useSharedQueryStates();
  const { account, opportunities, loading } = useAccount(entry.accountId);

  const opportunity = opportunities.find(
    (opportunity) => opportunity.id === entry.opportunityId,
  );

  const handleUserClick = (e: React.MouseEvent) => {
    e.preventDefault();
    // Close the sheet and navigate to user page@
    if (onClose) {
      onClose();
      // Use a longer delay to ensure the sheet is fully closed and any router.back() has completed
      setTimeout(() => {
        router.push(`/user/${entry.creator}`);
      }, 600);
    } else {
      // If no onClose, just navigate normally
      router.push(`/user/${entry.creator}`);
    }
  };

  const handleEditClick = () => {
    setEntryId(entry.id);
    setFormState("edit-entry");
    setModalState("open");
  };

  const canEdit = currentUser && currentUser.id === entry.creator;

  return (
    <div className="overflow-hidden rounded-xl shadow ring-1 ring-[#eee]">
      <div className="space-y-2 p-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {loading ? (
              <div className="h-5 w-32 animate-pulse rounded-md bg-neutral-100" />
            ) : !account ? (
              <p className="text-sm">{entry.accountId}</p>
            ) : (
              <Link
                target="_blank"
                href={`/accounts/${account.id}`}
                className="flex min-w-max items-center gap-2 truncate text-sm hover:underline"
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
              </Link>
            )}
          </div>
          <SeverityBadge severity={entry.severity} size="sm" />
        </div>

        <p className="break-words text-sm text-typography-secondary">
          {entry.description}
        </p>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <div
                  className={
                    !loading && opportunity == null
                      ? "flex select-none items-center gap-1.5 rounded-md border border-orange-300 bg-orange-50 px-3 py-1.5 text-orange-700"
                      : "flex select-none items-center gap-1.5 rounded-md bg-neutral-100 px-3 py-1.5 text-typography-secondary"
                  }
                >
                  <ChartNoAxesGantt className="size-4" />
                  <span className="font-medium text-xs">
                    {loading ? (
                      <div className="h-3 w-12 animate-pulse rounded bg-neutral-200" />
                    ) : (
                      new Intl.NumberFormat("en-US", {
                        style: "currency",
                        currency: "USD",
                        maximumFractionDigits: 0,
                      }).format(opportunity?.arr ?? 0)
                    )}
                  </span>
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {!loading && opportunity == null
                  ? "No Opportunity"
                  : "Opportunity ARR"}
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={async () => {
                    const params = currentParams.toString()
                      ? `?${currentParams.toString()}`
                      : "";
                    const copyUrl = `${window.location.origin}${pathname}${params ? `${params}&eid=${entry.id}` : `?eid=${entry.id}`}`;
                    await navigator.clipboard.writeText(copyUrl);
                    toast.success("Copied to clipboard");
                  }}
                  className="flex cursor-pointer items-center gap-1.5 rounded-md bg-neutral-100 px-3 py-1.5 font-medium text-typography-secondary text-xs"
                >
                  <ShareIcon className="size-4" />
                  Share
                </button>
              </TooltipTrigger>
              <TooltipContent>Copy URL</TooltipContent>
            </Tooltip>
            {canEdit && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    onClick={handleEditClick}
                    className="flex cursor-pointer items-center gap-1.5 rounded-md bg-neutral-100 px-3 py-1.5 font-medium text-typography-secondary text-xs hover:bg-neutral-200"
                  >
                    <EditIcon className="size-4" />
                    Edit
                  </button>
                </TooltipTrigger>
                <TooltipContent>Edit entry</TooltipContent>
              </Tooltip>
            )}
          </div>

          <Tooltip>
            <TooltipTrigger>
              {entry.user.avatar ? (
                <Link
                  className="cursor-pointer"
                  href={`/user/${entry.creator}`}
                  onClick={handleUserClick}
                >
                  <Image
                    width={24}
                    height={24}
                    alt={entry.user.name || ""}
                    src={entry.user.avatar || ""}
                    className="min-w-6 rounded-full bg-neutral-100"
                  />
                </Link>
              ) : (
                <Link
                  href={`/user/${entry.creator}`}
                  className="cursor-pointer"
                  onClick={handleUserClick}
                >
                  <div className="aspect-square size-6 min-w-6 rounded-full bg-neutral-100">
                    {entry.user.name?.charAt(0)}
                  </div>
                </Link>
              )}
            </TooltipTrigger>
            <TooltipContent>
              <p>{entry.user.name}</p>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>

      {entry.externalLinks.length > 0 && (
        <div className="bg-[#fafafa] px-3 py-2">
          <div className="flex flex-wrap gap-2">
            {entry.externalLinks.map((rawHref) => {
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
                  className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-white px-2.5 py-1 font-medium text-typography-secondary text-xs hover:bg-neutral-50 hover:text-typography focus:outline-none focus:ring-2 focus:ring-neutral-300"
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
        </div>
      )}
    </div>
  );
});
