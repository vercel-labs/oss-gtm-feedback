"use client";

import { useRef, useState } from "react";
import { ThumbsDown, ThumbsUp } from "lucide-react";
import { useAction } from "next-safe-action/hooks";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { submitInsightsFeedback } from "@/lib/actions/areas";
import { cn } from "@/lib/utils";

interface InsightsFeedbackProps {
  areaSlug: string;
  reportGeneratedAt: string;
}

export function InsightsFeedback({
  areaSlug,
  reportGeneratedAt,
}: InsightsFeedbackProps) {
  const [rating, setRating] = useState<"up" | "down" | null>(null);
  const [comment, setComment] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const feedbackRef = useRef<HTMLDivElement>(null);

  const { execute, isPending } = useAction(submitInsightsFeedback, {
    onSuccess: () => {
      setIsSubmitted(true);
    },
    onError: (error) => {
      console.error("Failed to submit feedback:", error);
    },
  });

  const handleRatingClick = (newRating: "up" | "down") => {
    const wasNull = rating === null;
    setRating(rating === newRating ? null : newRating);

    // Scroll into view when selecting a rating for the first time
    if (wasNull) {
      setTimeout(() => {
        feedbackRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "end",
        });
      }, 50);
    }
  };

  const handleSubmit = () => {
    if (!rating) return;

    execute({
      areaSlug,
      reportGeneratedAt,
      rating,
      comment: comment.trim() || undefined,
    });
  };

  if (isSubmitted) {
    return (
      <div className="mt-4 pt-4">
        <p className="text-center text-xs text-muted-foreground">
          Thanks for your feedback!
        </p>
      </div>
    );
  }

  return (
    <div ref={feedbackRef} className="mt-4 pt-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">
            Was this report helpful?
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleRatingClick("up")}
              className={cn(
                "rounded-md p-1.5 transition-colors hover:bg-muted",
                rating === "up" &&
                  "bg-emerald-100 text-emerald-600 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-400",
              )}
            >
              <ThumbsUp className="size-4 text-muted-foreground" />
            </button>
            <button
              type="button"
              onClick={() => handleRatingClick("down")}
              className={cn(
                "rounded-md p-1.5 transition-colors hover:bg-muted",
                rating === "down" &&
                  "bg-red-100 text-red-600 hover:bg-red-100 dark:bg-red-900/30 dark:text-red-400",
              )}
            >
              <ThumbsDown className="size-4 text-muted-foreground" />
            </button>
          </div>
        </div>

        {rating && (
          <div className="space-y-2">
            <Textarea
              placeholder={
                rating === "up"
                  ? "What did you find most useful? (optional)"
                  : "What could be improved? (optional)"
              }
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="min-h-[60px] resize-none text-sm md:text-xs"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                onClick={handleSubmit}
                disabled={isPending}
                className="h-7 text-xs"
              >
                {isPending ? "Sending..." : "Send feedback"}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
