"use client";

import { Link2, PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import Link from "next/link";
import RemoveFeedbackModal from "./remove-feedback-modal";

interface Props extends React.PropsWithChildren {
  feedbackId: string;
  shouldShowRelatedFeedback: boolean;
  creator: string | null;
  relatedFeedback: {
    slug: string;
    title: string;
  } | null;
}

export default function FeedbackPageFooter({
  feedbackId,
  shouldShowRelatedFeedback,
  creator,
  relatedFeedback,
  children,
}: Props) {
  const { setModalState, setFeedbackId, setFormState } = useSharedQueryStates();

  const handleClick = () => {
    setModalState("open");
    setFormState("entry");
    setFeedbackId(feedbackId);
  };

  return (
    <div className="-bottom-8 -translate-x-1/2 fixed left-1/2 z-10 flex flex-col items-center gap-0.5">
      {relatedFeedback && (
        <div className="flex w-max items-center rounded-full border border-gray-50/20 bg-[#252525] gap-1 shadow-2xl">
          <Button
            disabled
            className="flex items-center text-xs disabled:cursor-pointer disabled:bg-transparent disabled:opacity-100 gap-1 bg-white/10 rounded-full text-white"
          >
            <Link2 className="size-4 rotate-45" />
            <span className="text-xs">Related Request</span>
          </Button>
          <Link href={`/requests/${relatedFeedback.slug}`}>
            <Button className="flex cursor-pointer bg-white/5 items-center gap-2 rounded-full px-3 py-1 text-white hover:bg-neutral-800 dark:hover:bg-neutral-700 max-w-64">
              <span className="text-xs truncate">{relatedFeedback.title}</span>
            </Button>
          </Link>
          {creator && shouldShowRelatedFeedback && (
            <RemoveFeedbackModal feedbackId={feedbackId} creator={creator} />
          )}
        </div>
      )}
      <div className="flex w-max items-center rounded-full border border-gray-50/20 bg-[#252525] shadow-2xl">
        <Button
          onClick={handleClick}
          className="flex cursor-pointer items-center gap-2 rounded-full bg-transparent px-8 py-3 text-white hover:bg-neutral-800 dark:hover:bg-neutral-700"
        >
          <PlusIcon className="h-4 w-4" />
          Add Feedback
        </Button>
        {children}
      </div>
    </div>
  );
}
