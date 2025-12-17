import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { SearchParams } from "nuqs/server";

import PageWrapper from "@/components/page-wrapper";
import { SheetHeaderMetrics } from "@/components/sheet-header-metrics";
import { Card, CardContent } from "@/components/ui/card";
import { getAreasForRequest } from "@/lib/queries/areas";
import { getRequestArr } from "@/lib/queries/arr";
import { getFeedback } from "@/lib/queries/feedback";
import {
  getRequestBySlugOrId,
  getRequestWithFeedbackCount,
} from "@/lib/queries/requests";
import { getUserById } from "@/lib/queries/users";

import { loadSearchParams } from "./search-params";
import FeedbackPageFooter from "./ui/feedback-page-footer";
import FeedbackList from "./ui/feedback-list";
import FeedbackDetailHeaderWrapper from "./ui/feedback-detail-header-wrapper";
import { auth } from "@/lib/auth";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const requestWithCount = await getRequestWithFeedbackCount(slug);

  if (!requestWithCount) {
    notFound();
  }

  const description = requestWithCount.description
    ? `${requestWithCount.description.slice(0, 160)}${requestWithCount.description.length > 160 ? "..." : ""}`
    : `${requestWithCount.feedbackCount} customer feedback • Product feedback from customers`;

  return {
    title: requestWithCount.title,
    description,
    openGraph: {
      title: requestWithCount.title,
      description,
      type: "article",
      siteName: "gtm/feedback",
      images: ["/og"],
    },
    twitter: {
      card: "summary_large_image",
      title: requestWithCount.title,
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
  const request = await getRequestBySlugOrId({ slug });

  let relatedRequest: { slug: string; title: string } | null = null;

  if (request?.relatedRequestId) {
    const res = await getRequestBySlugOrId({
      id: request.relatedRequestId,
    });

    if (res) {
      relatedRequest = { slug: res.slug, title: res.title };
    }
  }

  if (!request) {
    notFound();
  }

  const [areas, feedbackItems, requestArr, requestCreator] = await Promise.all([
    getAreasForRequest(request.areaIds),
    getFeedback(request.id, true),
    getRequestArr(request.id),
    getUserById(request.creator ?? ""),
  ]);

  return (
    <PageWrapper className="space-y-12 pb-32 dark:bg-[#0a0a0a]">
      <FeedbackPageFooter
        requestId={request.id}
        creator={request.creator}
        relatedFeedback={relatedRequest}
        shouldShowRelatedFeedback={
          session?.user?.id === request.creator ||
          session?.user?.isAdmin === true
        }
      />
      <div className="mx-auto mt-12 w-full max-w-4xl shrink-0 space-y-4 px-4">
        <h1 className="text-balance text-center font-bold text-6xl dark:text-neutral-50">
          {request.title}
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400 text-sm">
          {request.description}
        </p>
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          <SheetHeaderMetrics
            areas={areas}
            feedbackItems={feedbackItems}
            user={requestCreator}
            openOppArr={requestArr}
            requestId={request.id}
          />
        </div>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <div className="shrink-0">
          <FeedbackDetailHeaderWrapper />
        </div>
        <Card className="flex flex-1 flex-col overflow-y-auto p-0">
          <CardContent className="flex-1 divide-y overflow-y-auto p-0">
            <FeedbackList requestId={request.id} {...possibleParams} />
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
