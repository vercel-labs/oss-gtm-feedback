"use client";

import {
  ArrowDownCircle,
  ArrowUpCircle,
  Blend,
  ChartNoAxesGantt,
  GalleryVerticalEnd,
} from "lucide-react";

import { areasSearchParams } from "@/app/(protected)/areas/search-params";
import {
  DynamicFilters,
  type FilterSection,
  type FilterSubsection,
} from "@/components/dynamic-filters";

export function FilterAreas() {
  const sections: FilterSection[] = [
    {
      label: "Sort by",
      icon: <></>,
      paramKey: "",
      items: [
        {
          label: "Total Feedback",
          icon: (
            <GalleryVerticalEnd className="size-3.5 text-muted-foreground" />
          ),
          paramKey: "sort",
          items: [
            {
              label: "High to Low",
              value: "feedback-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Low to High",
              value: "feedback-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
        {
          label: "Total Feedback",
          icon: <Blend className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          items: [
            {
              label: "High to Low",
              value: "feedback-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Low to High",
              value: "feedback-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
        {
          label: "Open Opp ARR",
          icon: <ChartNoAxesGantt className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          items: [
            {
              label: "High to Low",
              value: "arr-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Low to High",
              value: "arr-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
      ] as FilterSubsection[],
    },
  ];

  return (
    <DynamicFilters
      align="end"
      sections={sections}
      searchParams={areasSearchParams}
      clearAllValues={{ sort: null }}
    />
  );
}
