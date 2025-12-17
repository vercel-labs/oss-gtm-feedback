"use client";

import { acceptRelatedFeedback } from "@/lib/actions/feedback";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type RelatedFeedbackCardProps = {
  feedback: {
    id: string;
    title: string;
    description: string;
    slug: string | null;
    areaIds: string[];
    status: string;
  } | null;
  relatedFeedback: {
    id: string;
    title: string;
    description: string;
    slug: string | null;
    areaIds: string[];
    status: string;
  } | null;
  match: {
    relatedFeedbackId: string | null;
    confidence: number;
    reason?: string;
    candidates?: Array<{
      id: string;
      title: string;
      description: string;
      similarityScore: number;
      areaIds: string[];
    }>;
  };
};

export function RelatedFeedbackCard({
  feedback,
  relatedFeedback,
  match,
}: RelatedFeedbackCardProps) {
  const [isAccepting, setIsAccepting] = useState(false);
  const [isAccepted, setIsAccepted] = useState(false);
  const [isDenying, setIsDenying] = useState(false);
  const [isDenied, setIsDenied] = useState(false);
  const router = useRouter();

  if (!feedback) {
    return null;
  }

  const handleAccept = async () => {
    if (!match.relatedFeedbackId || !relatedFeedback) {
      return;
    }

    setIsAccepting(true);
    try {
      const result = await acceptRelatedFeedback({
        feedbackId: feedback.id,
        relatedFeedbackId: match.relatedFeedbackId,
      });

      if (result?.data?.success) {
        setIsAccepted(true);
        router.refresh();
      }
    } catch (error) {
      console.error("Error accepting related feedback:", error);
    } finally {
      setIsAccepting(false);
    }
  };

  const handleDeny = async () => {
    setIsDenying(true);
    try {
      const response = await fetch("/api/related-feedback/deny", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ feedbackId: feedback.id }),
      });

      if (response.ok) {
        setIsDenied(true);
        router.refresh();
      }
    } catch (error) {
      console.error("Error denying related feedback:", error);
    } finally {
      setIsDenying(false);
    }
  };

  // If no match found
  if (!match.relatedFeedbackId || !relatedFeedback) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>
            <Link
              href={`/requests/${feedback.slug || feedback.id}`}
              className="hover:underline"
            >
              {feedback.title}
            </Link>
          </CardTitle>
          <CardDescription className="line-clamp-2">
            {feedback.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-muted-foreground dark:text-neutral-400 text-sm">
            No related feedback found
          </div>
        </CardContent>
      </Card>
    );
  }

  // Determine confidence color
  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) {
      return "bg-green-500/10 text-green-700 border-green-500/20 dark:text-green-400 dark:bg-green-500/20";
    }
    if (confidence >= 0.5) {
      return "bg-yellow-500/10 text-yellow-700 border-yellow-500/20 dark:text-yellow-400 dark:bg-yellow-500/20";
    }
    return "bg-red-500/10 text-red-700 border-red-500/20 dark:text-red-400 dark:bg-red-500/20";
  };

  // Show match with accept button
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <Link
            href={`/requests/${feedback.slug || feedback.id}`}
            className="hover:underline"
          >
            {feedback.title}
          </Link>
        </CardTitle>
        <CardDescription className="line-clamp-2">
          {feedback.description}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="text-muted-foreground dark:text-neutral-400 text-sm">
              Related to:
            </span>
            <Badge
              variant="outline"
              className={getConfidenceColor(match.confidence)}
            >
              {Math.round(match.confidence * 100)}% confidence
            </Badge>
          </div>
          <Link
            href={`/requests/${relatedFeedback.slug || relatedFeedback.id}`}
            className="block rounded-md border dark:border-neutral-700 p-3 hover:bg-muted dark:hover:bg-neutral-800"
          >
            <div className="font-medium dark:text-neutral-100">
              {relatedFeedback.title}
            </div>
            <div className="text-muted-foreground dark:text-neutral-400 text-sm line-clamp-2">
              {relatedFeedback.description}
            </div>
          </Link>
          {match.reason && (
            <div className="text-muted-foreground dark:text-neutral-400 text-xs">
              {match.reason}
            </div>
          )}
        </div>
      </CardContent>
      <CardFooter className="flex gap-2">
        <Button
          onClick={handleAccept}
          disabled={isAccepting || isAccepted || isDenied}
          className="flex-1"
        >
          {isAccepted ? "Accepted" : isAccepting ? "Accepting..." : "Accept"}
        </Button>
        <Button
          onClick={handleDeny}
          disabled={isDenying || isDenied || isAccepted}
          variant="outline"
          className="flex-1"
        >
          {isDenied ? "Denied" : isDenying ? "Denying..." : "Deny"}
        </Button>
      </CardFooter>
    </Card>
  );
}
