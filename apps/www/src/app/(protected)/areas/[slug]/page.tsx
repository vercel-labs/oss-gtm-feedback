import { ChartNoAxesCombined } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { SearchParams } from "nuqs/server";

import PageWrapper from "@/components/page-wrapper";
import { Card, CardContent } from "@/components/ui/card";
import { getAreaBySlug } from "@/lib/queries/areas";
import { getFeedbackByArea } from "@/lib/queries/feedback";

import { loadSearchParams } from "../../requests/search-params";
import ProductAreaAnalytics from "./ui/analytics";
import FeedbackList from "./ui/feedback-list";
import ProductAreaHeader from "./ui/product-area-header";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;

  const area = await getAreaBySlug(slug);

  if (!area) {
    notFound();
  }

  const areaFeedbackItems = await getFeedbackByArea(area.id);

  const description =
    area.description ||
    `Product area with ${areaFeedbackItems.length} feedback items • Vercel product development`;

  return {
    title: area.name,
    description,
    openGraph: {
      title: area.name,
      description,
      type: "website",
      url: `/areas/${slug}`,
      siteName: "gtm/feedback",
      images: ["/og"],
    },
    twitter: {
      card: "summary_large_image",
      title: area.name,
      description,
      images: ["/og"],
    },
  };
}

interface Props {
  searchParams: Promise<SearchParams>;
  params: Promise<{ slug: string }>;
}

export default async function AreaPage({ params, searchParams }: Props) {
  const [{ slug }, possibleParams] = await Promise.all([
    params,
    loadSearchParams(searchParams),
  ]);

  const area = await getAreaBySlug(slug);

  if (!area) {
    notFound();
  }

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          {area.name}
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          {area.description}
        </p>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <div className="flex-shrink-0">
          <ProductAreaHeader
            areaName={area.name}
            accordionTrigger={
              <div className="inline-flex min-w-max cursor-pointer items-center gap-1.5 rounded-xl bg-card px-4 py-2 text-sm text-muted-foreground shadow-sm ring-1 ring-neutral-200 hover:bg-muted dark:text-neutral-400 dark:ring-neutral-700">
                <ChartNoAxesCombined className="size-4" />
                Analytics
              </div>
            }
          >
            <ProductAreaAnalytics areaId={area.id} slug={slug} />
          </ProductAreaHeader>
        </div>
        <Card className="flex flex-1 flex-col overflow-y-auto p-0">
          <CardContent className="flex-1 divide-y overflow-y-auto p-0">
            <FeedbackList areaId={area.id} {...possibleParams} />
          </CardContent>
        </Card>
      </div>
    </PageWrapper>
  );
}
