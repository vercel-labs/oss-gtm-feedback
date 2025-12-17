import {
  ArrowDownCircle,
  ArrowUpCircle,
  Blend,
  CalendarCheck2,
  CalendarSync,
  ChartNoAxesGantt,
  CircleDashed,
  CircleOff,
  Component,
  Flame,
  Ship,
  SquircleDashed,
  Zap,
} from "lucide-react";
import type { ReactNode } from "react";

import { feedbackSearchParams } from "@/app/(protected)/requests/search-params";
import {
  DynamicFilters,
  type FilterSection,
  type FilterSubsection,
} from "@/components/dynamic-filters";
import { severityIcons, severityLabels } from "@/lib/constants";
import { feedbackStatusEnum, severityEnum } from "@feedback/db/schema";
import type { FeedbackStatus, ProductArea } from "@feedback/db/types";
import { capitalizeFirst } from "@/lib/utils";

interface Props {
  productAreas?: Pick<ProductArea, "id" | "name" | "slug">[];
}

const statusIcons: Record<FeedbackStatus, ReactNode> = {
  open: <CircleDashed className="size-4 text-blue-700" />,
  shipped: <Ship className="size-4 text-green-700" />,
  deprioritized: <CircleOff className="size-4" />,
};

export function FilterFeedback({ productAreas }: Props) {
  const sections: FilterSection[] = [
    {
      label: "Filters",
      icon: <></>,
      paramKey: "",
      items: [
        {
          label: "Status",
          icon: <SquircleDashed className="size-3.5 text-muted-foreground" />,
          paramKey: "status",
          items: feedbackStatusEnum.enumValues.map((status) => ({
            label: capitalizeFirst(status),
            value: status,
            icon: statusIcons[status],
          })),
        },
        {
          label: "Severity",
          icon: <Flame className="size-3.5 text-muted-foreground" />,
          paramKey: "severity",
          items: severityEnum.enumValues.map((severity) => ({
            label: severityLabels[severity],
            value: severity,
            icon: severityIcons[severity],
          })),
        },
        ...(productAreas?.length
          ? [
              {
                label: "Product Area",
                icon: <Component className="size-3.5 text-muted-foreground" />,
                paramKey: "area",
                items: productAreas.map((area) => ({
                  label: area.name,
                  value: area.id,
                })),
              },
            ]
          : []),
      ],
    },
    {
      label: "Sort by",
      icon: <></>,
      paramKey: "",
      items: [
        {
          label: "Smart Sort",
          icon: <Zap className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          value: "smart-desc",
          tooltip: "Sorts by ARR, Total Entries, then most recently updated",
        },
        {
          label: "Total Entries",
          icon: <Blend className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          items: [
            {
              label: "High to Low",
              value: "entries-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Low to High",
              value: "entries-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
        {
          label: "Open Opp Arr",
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
        {
          label: "Created At",
          icon: <CalendarCheck2 className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          items: [
            {
              label: "Newest to Oldest",
              value: "created-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Oldest to Newest",
              value: "created-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
        {
          label: "Updated At",
          icon: <CalendarSync className="size-3.5 text-muted-foreground" />,
          paramKey: "sort",
          items: [
            {
              label: "Newest to Oldest",
              value: "updated-desc",
              icon: <ArrowDownCircle className="size-3.5" />,
            },
            {
              label: "Oldest to Newest",
              value: "updated-asc",
              icon: <ArrowUpCircle className="size-3.5" />,
            },
          ],
        },
      ] as FilterSubsection[],
    },
  ];

  return (
    <DynamicFilters
      sections={sections}
      searchParams={feedbackSearchParams}
      clearAllValues={{
        status: null,
        area: null,
        severity: null,
        sort: null,
      }}
    />
  );
}
