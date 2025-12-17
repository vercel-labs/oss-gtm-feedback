"use client";

import {
  AlertCircle,
  BarChart3,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Label,
  Pie,
  PieChart,
  XAxis,
} from "recharts";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Skeleton } from "@/components/ui/skeleton";
import { useRawAnalytics } from "@/hooks/use-raw-analytics";
import { formatARR } from "@/lib/format";
import type {
  CreatorData,
  FeedbackData,
  MonthlyRequestData,
  SeverityData,
} from "@/lib/queries/analytics";

interface CrunchesNumbersSectionProps {
  slug: string;
}

export function CrunchesNumbersSection({ slug }: CrunchesNumbersSectionProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const { data, isLoading, error, mutate } = useRawAnalytics(slug);

  return (
    <div className="mt-6 rounded-lg border">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex w-full items-center justify-between p-4 text-left transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-8 items-center justify-center rounded-md shadow-sm">
            <BarChart3 className="size-4" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Prefer more standard charts?
            </h3>
            <p className="text-xs text-muted-foreground">
              Crunch the numbers to see the raw data behind these insights
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isLoading && (
            <RefreshCw className="size-4 animate-spin text-muted-foreground" />
          )}
          {isExpanded ? (
            <ChevronUp className="size-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="size-5 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t px-4 pb-4">
          {isLoading && !data && <LoadingSkeleton />}

          {error && (
            <div className="flex flex-col items-center justify-center gap-3 py-8 text-center">
              <div className="flex size-10 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30">
                <AlertCircle className="size-5 text-red-600 dark:text-red-400" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  Failed to load analytics
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{error}</p>
              </div>
              <button
                type="button"
                onClick={() => mutate()}
                className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-foreground px-3 py-1.5 text-xs font-medium text-background transition-colors hover:bg-foreground/90"
              >
                <RefreshCw className="size-3" />
                Try again
              </button>
            </div>
          )}

          {data && !error && (
            <div className="mt-4 space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="md:col-span-2">
                  <MonthlyRequestsChart months={data.months} />
                </div>
                <div>
                  <FeedbackSummary feedback={data.feedback} />
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <CreatorsList creators={data.creators} />
                <SeverityRadar severity={data.severity} />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="mt-4 space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <div className="md:col-span-2">
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        <div>
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Skeleton className="h-48 w-full rounded-lg" />
        <Skeleton className="h-48 w-full rounded-lg" />
      </div>
    </div>
  );
}

const chartConfig = {
  requests: {
    label: "Requests",
    color: "var(--chart-1)",
  },
  feedback: {
    label: "Feedback",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig;

function MonthlyRequestsChart({ months }: { months: MonthlyRequestData[] }) {
  const totalRequests = months.reduce((sum, m) => sum + m.requestCount, 0);
  const totalFeedback = months.reduce((sum, m) => sum + m.feedbackCount, 0);

  // Transform data for Recharts
  const chartData = months.map((month) => ({
    date: month.monthStart,
    label: month.label,
    requests: month.requestCount,
    feedback: month.feedbackCount,
  }));

  return (
    <div className="flex h-full flex-col rounded-lg border bg-background p-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Requests over time
        </span>
        <span className="text-xs text-muted-foreground">
          {totalRequests} requests · {totalFeedback} feedback (past year)
        </span>
      </div>

      <ChartContainer config={chartConfig} className="mt-3 h-[140px]">
        <AreaChart
          data={chartData}
          margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="fillRequests" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="hsl(221 83% 53%)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="hsl(221 83% 53%)"
                stopOpacity={0.05}
              />
            </linearGradient>
            <linearGradient id="fillEntries" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="hsl(262 83% 58%)"
                stopOpacity={0.3}
              />
              <stop
                offset="95%"
                stopColor="hsl(262 83% 58%)"
                stopOpacity={0.05}
              />
            </linearGradient>
          </defs>
          <CartesianGrid
            vertical={false}
            strokeDasharray="3 3"
            className="stroke-muted"
          />
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={32}
            fontSize={11}
            className="fill-muted-foreground"
          />
          <ChartTooltip
            cursor={{ stroke: "hsl(var(--muted-foreground))", strokeWidth: 1 }}
            content={<ChartTooltipContent indicator="line" />}
          />
          <Area
            dataKey="entries"
            type="monotone"
            fill="url(#fillEntries)"
            stroke="hsl(262 83% 58%)"
            strokeWidth={2}
          />
          <Area
            dataKey="requests"
            type="monotone"
            fill="url(#fillRequests)"
            stroke="hsl(221 83% 53%)"
            strokeWidth={2}
          />
        </AreaChart>
      </ChartContainer>
    </div>
  );
}

function FeedbackSummary({ feedback }: { feedback: FeedbackData }) {
  const avgPerMonth = Math.round(feedback.totalFeedback / 12);

  return (
    <div className="flex h-full flex-col rounded-lg border bg-background p-4">
      <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        Feedback
      </span>

      <div className="mt-2">
        <div className="text-2xl font-bold tabular-nums tracking-tight text-foreground">
          {feedback.totalFeedback.toLocaleString()}
        </div>
        <p className="text-xs text-muted-foreground">in the past year</p>
      </div>

      <div className="mt-auto flex items-center gap-4 border-t pt-2">
        <div>
          <div className="text-base font-semibold tabular-nums text-foreground">
            {feedback.last30Days}
          </div>
          <p className="text-[10px] text-muted-foreground">last 30 days</p>
        </div>
        <div className="h-5 w-px bg-border" />
        <div>
          <div className="text-base font-semibold tabular-nums text-foreground">
            ~{avgPerMonth}
          </div>
          <p className="text-[10px] text-muted-foreground">avg/month</p>
        </div>
      </div>
    </div>
  );
}

function CreatorsList({ creators }: { creators: CreatorData[] }) {
  if (creators.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border bg-background p-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <Users className="size-8 text-muted-foreground/50" />
          <p className="text-xs text-muted-foreground">
            No creator data available
          </p>
        </div>
      </div>
    );
  }

  const topCreators = creators.slice(0, 5);
  const maxCount = Math.max(...topCreators.map((c) => c.requestCount), 1);

  return (
    <div className="rounded-lg border bg-background">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Top Contributors
        </span>
        <span className="text-[11px] text-muted-foreground">
          by request count
        </span>
      </div>

      <div className="divide-y">
        {topCreators.map((creator, index) => {
          const percentage = Math.round(
            (creator.requestCount / maxCount) * 100,
          );
          const initials = creator.name
            .split(" ")
            .map((n) => n[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();

          return (
            <div key={creator.userId} className="group relative px-4 py-2.5">
              <div
                className="absolute inset-y-0 left-0 bg-muted/80"
                style={{ width: `${percentage}%` }}
              />

              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-4 text-xs text-muted-foreground">
                    {index + 1}.
                  </span>
                  <Avatar className="size-6">
                    <AvatarImage
                      src={creator.image ?? undefined}
                      alt={creator.name}
                    />
                    <AvatarFallback className="text-[10px]">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <span className="text-sm font-medium">{creator.name}</span>
                </div>
                <span className="text-xs font-semibold tabular-nums text-foreground">
                  {creator.requestCount}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const severityChartConfig = {
  high: {
    label: "High",
    color: "hsl(0 84% 60%)",
  },
  medium: {
    label: "Medium",
    color: "hsl(45 93% 47%)",
  },
  low: {
    label: "Low",
    color: "hsl(142 71% 45%)",
  },
} satisfies ChartConfig;

function SeverityRadar({ severity }: { severity: SeverityData }) {
  const total = severity.high + severity.medium + severity.low;
  const totalArr = severity.highArr + severity.mediumArr + severity.lowArr;

  if (total === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-lg border bg-background p-4">
        <div className="flex flex-col items-center gap-2 text-center">
          <BarChart3 className="size-8 text-muted-foreground/50" />
          <p className="text-xs text-muted-foreground">
            No severity data available
          </p>
        </div>
      </div>
    );
  }

  const pieData = [
    { name: "high", value: severity.high, fill: "hsl(0 84% 60%)" },
    { name: "medium", value: severity.medium, fill: "hsl(45 93% 47%)" },
    { name: "low", value: severity.low, fill: "hsl(142 71% 45%)" },
  ];

  return (
    <div className="flex h-full flex-col rounded-lg border bg-background">
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Severity Breakdown
        </span>
        <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
          {formatARR(totalArr).replace(" ARR", "")} total
        </span>
      </div>

      <div className="flex flex-1 flex-col items-center justify-center pb-2">
        <ChartContainer
          config={severityChartConfig}
          className="mx-auto aspect-square w-full max-w-[200px]"
        >
          <PieChart>
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel />}
            />
            <Pie
              data={pieData}
              dataKey="value"
              nameKey="name"
              startAngle={180}
              endAngle={0}
              innerRadius={60}
              outerRadius={100}
              cornerRadius={4}
              paddingAngle={3}
              strokeWidth={0}
            >
              {pieData.map((entry) => (
                <Cell key={entry.name} fill={entry.fill} />
              ))}
              <Label
                content={({ viewBox }) => {
                  if (viewBox && "cx" in viewBox && "cy" in viewBox) {
                    return (
                      <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle">
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) - 16}
                          className="fill-foreground text-2xl font-bold"
                        >
                          {total.toLocaleString()}
                        </tspan>
                        <tspan
                          x={viewBox.cx}
                          y={(viewBox.cy || 0) + 4}
                          className="fill-muted-foreground text-xs"
                        >
                          entries
                        </tspan>
                      </text>
                    );
                  }
                }}
              />
            </Pie>
          </PieChart>
        </ChartContainer>

        <div className="-mt-8 flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-1.5">
              <div className="size-2 rounded-full bg-emerald-500" />
              <span className="text-xs font-medium">Low</span>
              <span className="text-xs text-muted-foreground">
                {severity.low}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="size-2 rounded-full bg-amber-400" />
              <span className="text-xs font-medium">Med</span>
              <span className="text-xs text-muted-foreground">
                {severity.medium}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="size-2 rounded-full bg-red-500" />
              <span className="text-xs font-medium">High</span>
              <span className="text-xs text-muted-foreground">
                {severity.high}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-center gap-3 text-[10px] text-muted-foreground">
            <span>{formatARR(severity.lowArr).replace(" ARR", "")}</span>
            <span>·</span>
            <span>{formatARR(severity.mediumArr).replace(" ARR", "")}</span>
            <span>·</span>
            <span>{formatARR(severity.highArr).replace(" ARR", "")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
