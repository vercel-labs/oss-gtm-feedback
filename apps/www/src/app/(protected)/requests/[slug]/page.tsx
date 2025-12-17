import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { SearchParams } from "nuqs/server";

import PageWrapper from "@/components/page-wrapper";
import { SheetHeaderMetrics } from "@/components/sheet-header-metrics";
import { Card, CardContent } from "@/components/ui/card";
import { getAreasForFeedback } from "@/lib/queries/areas";
import { getFeedbackArr } from "@/lib/queries/arr";
import { getEntries } from "@/lib/queries/entries";
import {
  getFeedbackItemBySlugOrId,
  getFeedbackWithEntriesCount,
} from "@/lib/queries/feedback";
import { getUserById } from "@/lib/queries/users";

import { loadSearchParams } from "./search-params";
import FeedbackPageFooter from "./ui/feedback-page-footer";
import EntriesList from "./ui/entries-list";
import FeedbackDetailHeaderWrapper from "./ui/feedback-detail-header-wrapper";
import { auth } from "@/lib/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const feedbackWithCount = await getFeedbackWithEntriesCount(slug);

  if (!feedbackWithCount) {
    notFound();
  }

  const description = feedbackWithCount.description
    ? `${feedbackWithCount.description.slice(0, 160)}${feedbackWithCount.description.length > 160 ? "..." : ""}`
    : `${feedbackWithCount.entriesCount} customer requests • Product feedback from Vercel customers`;

  return {
    title: feedbackWithCount.title,
    description,
    openGraph: {
      title: feedbackWithCount.title,
      description,
      type: "article",
      siteName: "gtm/feedback",
      images: ["/og"],
    },
    twitter: {
      card: "summary_large_image",
      title: feedbackWithCount.title,
      description,
      images: ["/og"],
    },
  };
}

export default async function FeedbackItemPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ slug }, session, possibleParams] = await Promise.all([
    params,
    auth(),
    loadSearchParams(searchParams),
  ]);
  const feedbackItem = await getFeedbackItemBySlugOrId({ slug });

  let relatedFeedback: { slug: string; title: string } | null = null;

  if (feedbackItem?.relatedFeedbackId) {
    const res = await getFeedbackItemBySlugOrId({
      id: feedbackItem.relatedFeedbackId,
    });

    if (res) {
      relatedFeedback = { slug: res.slug ?? "", title: res.title };
    }
  }

  if (!feedbackItem || !session?.user) {
    notFound();
  }

  const [areas, entries, feedbackArr, feedbackCreator] = await Promise.all([
    getAreasForFeedback(feedbackItem.areaIds),
    getEntries(feedbackItem.id, true),
    getFeedbackArr(feedbackItem.id),
    getUserById(feedbackItem.creator ?? ""),
  ]);

  return (
    <PageWrapper className="space-y-12 pb-32 dark:bg-[#0a0a0a]">
      <FeedbackPageFooter
        feedbackId={feedbackItem.id}
        creator={feedbackItem.creator}
        relatedFeedback={relatedFeedback}
        shouldShowRelatedFeedback={
          session?.user.id === feedbackItem.creator || session?.user.isAdmin
        }
      />
      <div className="mx-auto mt-12 w-full max-w-4xl shrink-0 space-y-4 px-4">
        <h1 className="text-balance text-center font-bold text-6xl dark:text-neutral-50">
          {feedbackItem.title}
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400 text-sm">
          {feedbackItem.description}
        </p>
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          <SheetHeaderMetrics
            areas={areas}
            entries={entries}
            user={feedbackCreator}
            openOppArr={feedbackArr}
            feedbackId={feedbackItem.id}
          />
        </div>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <div className="shrink-0">
          <FeedbackDetailHeaderWrapper />
        </div>
        <Card className="flex flex-1 flex-col overflow-y-auto p-0">
          <CardContent className="flex-1 divide-y overflow-y-auto p-0">
            <EntriesList feedbackId={feedbackItem.id} {...possibleParams} />
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
