import type { Metadata } from "next";
import { notFound } from "next/navigation";

import PageWrapper from "@/components/page-wrapper";
import { getUserWrappedData } from "@/lib/actions/wrapped";
import { auth } from "@/lib/auth";
import { wrappedEnabled } from "@/lib/flags";

import { PersonaCard } from "./persona-card";
import { WrappedGrid } from "./wrapped-grid";

export const metadata: Metadata = {
  title: "Your Wrapped",
  description: "Your annual feedback impact summary",
};

export default async function WrappedPage() {
  const isEnabled = await wrappedEnabled();

  if (!isEnabled) {
    notFound();
  }

  const session = await auth();

  if (!session?.user?.id) {
    notFound();
  }

  const { stats, persona } = await getUserWrappedData(session.user.id);
  const year = new Date().getFullYear();

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar pb-4 dark:bg-[#0a0a0a]">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          {year} Wrapped
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Your impact and contributions to GTM Feedback throughout the year
        </p>
      </div>

      <div className="mx-auto mt-12 w-full max-w-6xl px-4">
        <PersonaCard
          archetype={persona.archetype}
          explanation={persona.explanation}
        />
      </div>

      <div className="mx-auto mt-6 flex min-h-0 w-full max-w-6xl flex-1 px-4">
        <WrappedGrid stats={stats} />
      </div>
    </PageWrapper>
  );
}
