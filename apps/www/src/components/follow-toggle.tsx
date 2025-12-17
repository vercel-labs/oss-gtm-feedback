"use client";

import { Heart, Users } from "lucide-react";
import { useSession } from "next-auth/react";
import { useAction } from "next-safe-action/hooks";

import { Badge } from "@/components/ui/badge";
import {
  followFeedbackItem,
  unfollowFeedbackItem,
} from "@/lib/actions/feedback";
import type { FeedbackItem } from "@feedback/db/types";
import { cn } from "@/lib/utils";

export function FollowerCountBadge({
  feedback,
}: {
  feedback: FeedbackItem | null;
}) {
  const followerCount = feedback?.followers?.length ?? 0;

  return (
    <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
      <Users className="size-4" />
      <span className="font-medium text-xs">
        {followerCount} {followerCount === 1 ? "follower" : "followers"}
      </span>
    </Badge>
  );
}

export function FollowButton({
  feedback,
  onChange,
}: {
  feedback: FeedbackItem | null;
  onChange: () => void;
}) {
  const { data: session } = useSession();

  const { execute: follow, isPending: followPending } = useAction(
    followFeedbackItem,
    {
      onSuccess: () => {
        onChange();
      },
    },
  );

  const { execute: unfollow, isPending: unfollowPending } = useAction(
    unfollowFeedbackItem,
    {
      onSuccess: () => {
        onChange();
      },
    },
  );

  if (session?.user == null || feedback == null) {
    return (
      <Badge
        className={cn(
          "group cursor-pointer gap-1.5 rounded-full px-3 py-2 font-medium text-sm transition-colors",
          "border border-neutral-300 dark:border-neutral-600 border-dashed bg-transparent dark:bg-transparent text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/50",
        )}
      >
        <Heart className="size-4 fill-none group-hover:fill-current" />
        <span className="font-medium text-xs">Follow</span>
      </Badge>
    );
  }

  const isFollowed = feedback?.followers?.includes(session?.user.id);

  const handleToggle = () => {
    if (isFollowed) {
      unfollow({ feedbackId: feedback.id });
    } else {
      follow({ feedbackId: feedback.id });
    }
  };

  return (
    <Badge
      onClick={handleToggle}
      className={cn(
        "group cursor-pointer gap-1.5 rounded-full px-3 py-2 font-medium text-sm transition-colors",
        isFollowed
          ? "bg-neutral-100 dark:bg-neutral-800 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800"
          : "border border-neutral-300 dark:border-neutral-600 border-dashed bg-transparent dark:bg-transparent text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-800/50",
        followPending || unfollowPending ? "opacity-60" : "opacity-100",
      )}
    >
      {isFollowed ? (
        <Heart className="size-4 fill-current group-hover:fill-none" />
      ) : (
        <Heart className="size-4 fill-none group-hover:fill-current" />
      )}
      <span className="font-medium text-xs">
        {isFollowed ? "Following" : "Follow"}
      </span>
    </Badge>
  );
}
