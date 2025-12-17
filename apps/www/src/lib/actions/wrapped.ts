"use server";

import { redis } from "@feedback/redis";
import { wrappedPersonaAgent } from "@feedback/ai/wrapped";

import type { WrappedStats } from "../queries/wrapped";
import { getUserWrappedStats } from "../queries/wrapped";

export interface UserPersona {
  archetype: string;
  explanation: string;
}

export interface WrappedData {
  stats: WrappedStats;
  persona: UserPersona;
  cachedAt: string;
}

export async function generateUserPersona(
  stats: WrappedStats,
  year: number = new Date().getFullYear(),
): Promise<UserPersona> {
  const result = await wrappedPersonaAgent.generate({
    prompt: `Analyze this user's ${year} GTM feedback stats and assign them a single archetype:

Stats:
- Total Feature Requests Created: ${stats.totalFeedbackCreated}
- Requests Shipped to Production: ${stats.feedbackShipped}
- Customer Feedback Entries Logged: ${stats.totalEntriesCreated}
- Highest Single Opportunity ARR: $${stats.highestArrOpportunity.arr.toLocaleString()} ${stats.highestArrOpportunity.accountName ? `(${stats.highestArrOpportunity.accountName})` : ""}
- Total Unique Accounts: ${stats.totalAccounts.count}
- Total Pipeline ARR Across Accounts: $${stats.totalAccounts.totalArr.toLocaleString()}
- Most Referenced Account: ${stats.mostReferencedAccount.accountName || "N/A"} (${stats.mostReferencedAccount.count} entries)

Select the ONE archetype that best fits their contribution pattern and provide a personalized explanation.`,
  });

  return {
    archetype: result.output.archetype,
    explanation: result.output.explanation,
  };
}

export async function getUserWrappedData(
  userId: string,
  year: number = new Date().getFullYear(),
): Promise<WrappedData> {
  const cacheKey = `wrapped:${year}:${userId}`;

  // check redis cache first
  const cached = await redis.get<WrappedData>(cacheKey);
  if (cached) {
    return cached;
  }

  // generate fresh data
  const stats = await getUserWrappedStats(userId, year);
  const persona = await generateUserPersona(stats, year);

  const wrappedData: WrappedData = {
    stats,
    persona,
    cachedAt: new Date().toISOString(),
  };

  // cache for 24 hours
  await redis.set(cacheKey, wrappedData, { ex: 86400 });

  return wrappedData;
}
