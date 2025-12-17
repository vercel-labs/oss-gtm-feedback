import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";

import PageWrapper from "@/components/page-wrapper";
import { Card, CardContent } from "@/components/ui/card";

import FeedbackHeaderWrapper from "./ui/feedback-header-wrapper";
import FeedbackList from "./ui/feedback-list";

export const metadata: Metadata = {
  title: "Feature Requests",
  description:
    "Browse and explore all product feedback items and customer entries with advanced filtering and sorting",
  openGraph: {
    title: "Feature Requests",
    description:
      "Browse and explore all product feedback items and customer entries with advanced filtering and sorting",
    type: "website",
    url: "/feedback",
    siteName: "gtm/feedback",
    images: ["/og"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Feature Requests",
    description:
      "Browse and explore all product feedback items and customer entries with advanced filtering and sorting",
    images: ["/og"],
  },
};

interface Props {
  searchParams: Promise<SearchParams>;
}

export default function FeedbackPage({ searchParams }: Props) {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          Feature Requests
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Browse all feature requests from the field with ARR impact and
          feedback entries.
        </p>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <div className="flex-shrink-0">
          <FeedbackHeaderWrapper />
        </div>
        <Card className="flex flex-1 flex-col overflow-y-auto p-0">
          <CardContent className="flex-1 divide-y overflow-y-auto p-0">
            <FeedbackList searchParams={searchParams} />
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
