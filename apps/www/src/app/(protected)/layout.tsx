import type { ReactNode } from "react";
import { Suspense } from "react";

import { AppSidebar } from "@/components/app-sidebar";
import { DynamicBreadcrumbs } from "@/components/dynamic-breadcrumbs";
import GlobalFeedbackModal from "@/components/global-feedback";
import { GlobalSearch } from "@/components/global-search";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  enableLeaderboard,
  searchButtonPlacement,
  showDeployButton,
} from "@/flags";
import { AIDevtools } from "./ui/ai-devtools";

export default async function ProtectedLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  const [leaderboardEnabled, deployButtonVisible, searchPlacement] =
    await Promise.all([
      enableLeaderboard(),
      showDeployButton(),
      searchButtonPlacement(),
    ]);

  return (
    <SidebarProvider>
      {process.env.NODE_ENV === "development" && <AIDevtools />}
      <Suspense fallback={<div className="min-w-64 bg-sidebar" />}>
        <AppSidebar
          showDeployButton={deployButtonVisible}
          showLeaderboard={leaderboardEnabled}
        />
      </Suspense>
      <SidebarInset>
        <header className="sticky top-0 z-10 flex h-16 shrink-0 items-center gap-6 rounded-t-xl bg-background relative">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Suspense fallback={<div>Home</div>}>
              <DynamicBreadcrumbs />
            </Suspense>
          </div>
          {searchPlacement === "center" ? (
            <div className="absolute left-1/2 -translate-x-1/2">
              <GlobalSearch />
            </div>
          ) : (
            <div className="ml-auto mr-4">
              <GlobalSearch />
            </div>
          )}
        </header>
        <main className="relative flex flex-1 flex-col overflow-hidden rounded-b-xl">
          {children}
          <Suspense fallback={<div />}>
            <GlobalFeedbackModal />
          </Suspense>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
