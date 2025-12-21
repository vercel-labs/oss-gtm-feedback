"use client";

import { formatDistanceToNow } from "date-fns";
import { Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import UserAvatar from "@/components/user-avatar";
import { useAreaInsights } from "@/hooks/use-area-insights";
import { useUser } from "@/hooks/use-user";
import type { InsightSection } from "@/lib/area-insights/schema";

import { CrunchesNumbersSection } from "./crunches-numbers-section";
import { ImportanceBadge } from "./importance-badge";
import { InsightsFeedback } from "./insights-feedback";
import { InsightsLoading } from "./insights-loading";
import { VisualCard } from "./visual-card";

interface AreaInsightsClientProps {
  slug: string;
}

export function AreaInsightsClient({ slug }: AreaInsightsClientProps) {
  const {
    report,
    generatedAt,
    generatorUserId,
    isLoading,
    isRegenerating,
    error,
    regenerate,
  } = useAreaInsights(slug);

  // Track if loading is taking a while (likely generating, not cached)
  const [showFullLoading, setShowFullLoading] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      setShowFullLoading(false);
      return;
    }

    // After 500ms of loading, show the full loading state
    const timer = setTimeout(() => {
      setShowFullLoading(true);
    }, 500);

    return () => clearTimeout(timer);
  }, [isLoading]);

  // Fetch the user who generated this report
  const { user: generatorUser } = useUser(generatorUserId);

  // Regenerating always shows full loading state immediately
  if (isRegenerating) {
    return <InsightsLoading isRegenerating />;
  }

  // Initial load: show spinner briefly, then full loading if it takes a while
  if (isLoading) {
    if (showFullLoading) {
      return <InsightsLoading />;
    }
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="size-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Show error state if present
  if (error) {
    return (
      <div className="rounded-lg border border-destructive bg-destructive/5 p-4 text-sm flex items-center justify-between text-destructive">
        <p>{error}</p>
        <button
          type="button"
          onClick={regenerate}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-white px-3 py-1.5 text-xs font-semibold text-gray-900 shadow-xs ring-1 ring-inset ring-gray-300 hover:bg-gray-50"
        >
          <RefreshCw className="size-3" />
          Try Again
        </button>
      </div>
    );
  }

  // No report or empty sections
  if (!report || report.sections.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-4 text-sm text-muted-foreground">
        <p>
          No AI-generated insights yet for this area. Insights will appear here
          once there is enough feedback to analyze.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {generatedAt && (
            <span className="text-xs text-muted-foreground flex items-center gap-1">
              Last generated{" "}
              {formatDistanceToNow(generatedAt, { addSuffix: true })}
              {generatorUser && (
                <>
                  {" "}
                  by
                  <UserAvatar
                    user={generatorUser}
                    align="start"
                    showTooltip
                    className="inline-flex size-4 ring-1 ring-gray-100"
                  />
                </>
              )}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={regenerate}
            disabled={isRegenerating}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-sm bg-white px-2 py-1 text-xs font-semibold text-gray-900 shadow-xs ring-1 ring-inset ring-gray-300 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white/10 dark:text-white dark:shadow-none dark:ring-white/5 dark:hover:bg-white/20"
          >
            <RefreshCw className="size-3" />
            Regenerate
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {report.sections.map((section) => (
          <SectionCard
            key={section.id}
            section={section}
            areaSlug={report.slug}
          />
        ))}
      </div>
      <CrunchesNumbersSection slug={slug} />
      <InsightsFeedback
        areaSlug={slug}
        reportGeneratedAt={report.generatedAt}
      />
    </div>
  );
}

function SectionCard({
  section,
  areaSlug,
}: {
  section: InsightSection;
  areaSlug: string;
}) {
  return (
    <div className="rounded-md border bg-muted/30 p-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{section.title}</span>
            <ImportanceBadge importance={section.importance} />
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {section.summary}
          </p>
        </div>
      </div>

      {section.visuals.length > 0 && (
        <div
          className={`mt-3 grid w-full gap-3 ${section.visuals.length === 1 ? "" : "md:grid-cols-2"}`}
        >
          {section.visuals.map((visual, index) => (
            <VisualCard
              key={`${visual.kind}-${index}`}
              visual={visual}
              areaSlug={areaSlug}
            />
          ))}
        </div>
      )}
    </div>
  );
}
