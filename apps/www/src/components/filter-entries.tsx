import {
  ArrowDownCircle,
  ArrowUpCircle,
  CalendarCheck2,
  ChartNoAxesGantt,
  Flame,
} from "lucide-react";

import { feedbackDetailSearchParams } from "@/app/(protected)/requests/[slug]/search-params";
import {
  DynamicFilters,
  type FilterSection,
  type FilterSubsection,
} from "@/components/dynamic-filters";
import { severityIcons, severityLabels } from "@/lib/constants";
import { severityEnum } from "@feedback/db/schema";

export function FilterEntries() {
  const sections: FilterSection[] = [
    {
      label: "Filters",
      icon: <></>,
      paramKey: "",
      items: [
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
      ],
    },
    {
      label: "Sort by",
      icon: <></>,
      paramKey: "",
      items: [
        {
          label: "Account ARR",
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
      ] as FilterSubsection[],
    },
  ];

  return (
    <DynamicFilters
      sections={sections}
      searchParams={feedbackDetailSearchParams}
      clearAllValues={{
        severity: null,
        sort: null,
      }}
    />
  );
}
