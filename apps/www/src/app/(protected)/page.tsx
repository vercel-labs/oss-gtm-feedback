import PageWrapper from "@/components/page-wrapper";

import CreateFeedbackButton from "./ui/create-feedback-button";
import RecentActivity from "./ui/recent-activity";

export default async function DashboardPage() {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-24">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-gray-50">
          What's New?
        </h1>
        <p className="mt-3 mb-8 text-balance text-center text-muted-foreground dark:text-gray-400">
          Here's what's changed in the last 30 days.
        </p>
        <CreateFeedbackButton />
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3 px-4">
        <RecentActivity />
      </div>
    </PageWrapper>
  );
}
