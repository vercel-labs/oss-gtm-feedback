import Link from "next/link";

import PageWrapper from "@/components/page-wrapper";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getTopSubmitters } from "@/lib/queries/feedback";
import { getInitials } from "@/lib/utils";

const getRankDisplay = (index: number) => {
  switch (index) {
    case 0:
      return "🥇";
    case 1:
      return "🥈";
    case 2:
      return "🥉";
    default:
      return `#${index + 1}`;
  }
};

const isTopThree = (index: number) => index < 3;

interface LeaderboardSectionProps {
  title: string;
  description: string;
  submitters: Awaited<ReturnType<typeof getTopSubmitters>>;
}

function LeaderboardSection({
  title,
  description,
  submitters,
}: LeaderboardSectionProps) {
  return (
    <div className="rounded-lg border bg-card dark:bg-card p-6">
      <h2 className="mb-1 font-semibold text-xl dark:text-neutral-100">
        {title}
      </h2>
      <p className="mb-4 text-muted-foreground dark:text-neutral-400 text-sm">
        {description}
      </p>
      {submitters.length === 0 ? (
        <div className="py-8 text-center text-muted-foreground">
          No submissions in this period
        </div>
      ) : (
        <div className="space-y-1">
          {submitters.map((submitter, index) => (
            <Link
              key={submitter.id}
              href={`/user/${submitter.id}`}
              className={`flex items-center gap-3 rounded-lg transition-colors ${
                isTopThree(index)
                  ? "border border-amber-200/30 dark:border-amber-600/30 bg-gradient-to-r from-amber-50/50 to-yellow-50/50 dark:from-amber-600/20 dark:to-yellow-600/20 p-3 hover:from-amber-100/50 hover:to-yellow-100/50 dark:hover:from-amber-600/30 dark:hover:to-yellow-600/30"
                  : "p-3 hover:bg-muted/50"
              }`}
            >
              <div
                className={`w-8 text-right font-medium ${
                  isTopThree(index)
                    ? "text-xl"
                    : "text-muted-foreground text-sm"
                }`}
              >
                {getRankDisplay(index)}
              </div>
              <Avatar className="size-10">
                <AvatarImage src={submitter.avatar ?? undefined} />
                <AvatarFallback className="bg-gray-500 text-sm text-white">
                  {getInitials(submitter.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate font-medium dark:text-neutral-100">
                    {submitter.name}
                  </p>
                  <span className="shrink-0 rounded-full bg-muted dark:bg-neutral-800 px-2 py-0.5 font-medium text-xs dark:text-neutral-300">
                    {submitter.entries}{" "}
                    {submitter.entries === 1 ? "entry" : "entries"}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function LeaderboardPage() {
  const [allTimeSubmitters, last30DaysSubmitters, lastWeekSubmitters] =
    await Promise.all([
      getTopSubmitters({ daysAgo: 365 * 10, limit: 5 }), // 10 years for "all time"
      getTopSubmitters({ daysAgo: 30, limit: 5 }),
      getTopSubmitters({ daysAgo: 7, limit: 5 }),
    ]);

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          Leaderboard
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Top contributors based on feedback submissions across different time
          periods.
        </p>
      </div>

      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-6 px-4">
        <LeaderboardSection
          title="All Time"
          description="Top 5 contributors of all time"
          submitters={allTimeSubmitters}
        />

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <LeaderboardSection
            title="Last 30 Days"
            description="Top 5 contributors in the last month"
            submitters={last30DaysSubmitters}
          />

          <LeaderboardSection
            title="Last 7 Days"
            description="Top 5 contributors this week"
            submitters={lastWeekSubmitters}
          />
        </div>
      </div>
    </PageWrapper>
  );
}
