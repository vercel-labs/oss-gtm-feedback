"use client";

import { motion } from "motion/react";

import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { formatARR } from "@/lib/format";
import type { WrappedStats } from "@/lib/queries/wrapped";

interface WrappedGridProps {
  stats: WrappedStats;
}

export function WrappedGrid({ stats }: WrappedGridProps) {
  return (
    <div className="grid w-full auto-rows-min grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {/* large card - total feedback (spans 2 cols on lg) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0 }}
        className="lg:col-span-2"
      >
        <Card className="h-full">
          <CardHeader>
            <div className="flex items-baseline gap-3">
              <CardTitle className="text-5xl">
                {stats.totalFeedbackCreated}
              </CardTitle>
              <span className="text-2xl font-medium">Requests</span>
            </div>
            <CardDescription className="mt-2">
              The total feature requests you created this year
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>

      {/* medium card - feedback shipped */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.05 }}
      >
        <Card className="h-full">
          <CardHeader>
            <div className="flex items-baseline gap-3">
              <CardTitle className="text-4xl">
                {stats.feedbackShipped}
              </CardTitle>
              <span className="text-xl font-medium">Shipped Requests</span>
            </div>
            <CardDescription className="mt-2">
              Your total feature requests that were shipped to production
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>

      {/* medium card - total entries */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.1 }}
      >
        <Card className="h-full">
          <CardHeader>
            <div className="flex items-baseline gap-3">
              <CardTitle className="text-4xl">
                {stats.totalEntriesCreated}
              </CardTitle>
              <span className="text-xl font-medium">Feedback</span>
            </div>
            <CardDescription className="mt-2">
              Customer feedback entries you logged
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>

      {/* large card - highest arr opportunity (spans 2 cols) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.15 }}
        className="lg:col-span-2"
      >
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-5xl">
              {formatARR(stats.highestArrOpportunity.arr)}
            </CardTitle>
            <CardDescription>
              Largest opportunity linked to your feedback
              {stats.highestArrOpportunity.accountName && (
                <span className="ml-2 text-foreground">
                  • {stats.highestArrOpportunity.accountName}
                </span>
              )}
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>

      {/* large card - most referenced account (spans 2 cols) */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.2 }}
        className="lg:col-span-2"
      >
        <Card className="h-full">
          <CardHeader>
            <CardTitle className="text-3xl">
              {stats.mostReferencedAccount.accountName ?? "No account data"}
            </CardTitle>
            <CardDescription>
              Your most referenced account
              {stats.mostReferencedAccount.count > 0 && (
                <span className="ml-2 text-foreground">
                  • {stats.mostReferencedAccount.count} entries
                </span>
              )}
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>

      {/* medium card - total accounts */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, delay: 0.25 }}
      >
        <Card className="h-full">
          <CardHeader>
            <div className="flex items-baseline gap-3">
              <CardTitle className="text-4xl">
                {stats.totalAccounts.count}
              </CardTitle>
              <span className="text-xl font-medium">Accounts</span>
            </div>
            <CardDescription className="mt-2">
              Unique accounts with{" "}
              <span className="font-bold font-mono">
                {formatARR(stats.totalAccounts.totalArr)}
              </span>{" "}
              total pipeline
            </CardDescription>
          </CardHeader>
        </Card>
      </motion.div>
    </div>
  );
}
