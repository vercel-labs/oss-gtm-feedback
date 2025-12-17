"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TopSubmitter } from "@/lib/queries/feedback";
import { cn, getInitials } from "@/lib/utils";

interface Props {
  topSubmitters: TopSubmitter[];
  onClose?: () => void;
  prefixDivider?: boolean;
}

export function TopSubmittersAvatars({
  topSubmitters,
  onClose,
  prefixDivider,
}: Props) {
  const router = useRouter();

  const _handleSubmitterClick = (submitterId: string) => (e: MouseEvent) => {
    e.preventDefault();
    onClose?.();
    // Use a longer delay to ensure the sheet is fully closed and any router.back() has completed
    setTimeout(() => {
      router.push(`/user/${submitterId}`);
    }, 600);
  };

  if (topSubmitters.length === 0) {
    return null;
  }

  return (
    <>
      {prefixDivider && <div className="mr-2 ml-px h-4 w-px bg-gray-50/20" />}
      <div
        className={cn(
          "-space-x-1.5 flex items-center",
          prefixDivider ? "mr-1" : "",
        )}
      >
        {topSubmitters.slice(0, 3).map((submitter, index) => (
          <Tooltip key={`${submitter.name}-${index}`}>
            <TooltipTrigger asChild>
              <Link
                href={`/user/${submitter.id}`}
                className={cn(
                  `relative size-6 min-w-6 cursor-pointer rounded-full transition-transform hover:scale-110`,
                  index === 0 ? "" : "ring-1 ring-white ring-inset",
                )}
              >
                <Avatar className="size-6">
                  <AvatarImage src={submitter.avatar ?? undefined} />
                  <AvatarFallback className="bg-gray-500 text-white text-xs">
                    {getInitials(submitter.name)}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </TooltipTrigger>
            <TooltipContent>
              <p>
                {submitter.name} • {submitter.entries}{" "}
                {submitter.entries === 1 ? "entry" : "entries"}
              </p>
            </TooltipContent>
          </Tooltip>
        ))}
      </div>
    </>
  );
}
