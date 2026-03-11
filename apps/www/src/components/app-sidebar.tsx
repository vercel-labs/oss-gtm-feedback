"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import useSharedQueryStates from "@/hooks/use-shared-query-states";

import NavLinks from "./nav-links";
import { NavUser } from "./nav-user";
import { Button } from "./ui/button";

function SidebarTriggerButton() {
  const { setModalState, setFormState } = useSharedQueryStates();

  return (
    <Button
      type="button"
      className="w-full cursor-pointer gap-2 rounded-full shadow-lg bg-gradient-to-r from-blue-500 via-blue-600 to-blue-700 hover:from-blue-600 hover:via-blue-700 hover:to-blue-800 text-white shadow-blue-500/50 hover:shadow-blue-600/60 transition-all duration-200"
      onClick={() => {
        setModalState("open");
        setFormState("feedback");
      }}
    >
      <span className="flex items-center">Add Feedback</span>
      <kbd className="inline-flex h-5 max-h-full items-center rounded bg-white/10 dark:bg-transparent px-1.5 font-[inherit] font-medium text-[0.625rem] text-white ring-1 ring-white/10 dark:ring-white/20 ring-inset">
        ⌘ N
      </kbd>
    </Button>
  );
}

export function AppSidebar(props: ComponentProps<typeof Sidebar>) {
  return (
    <Sidebar variant="inset" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-full bg-black text-white">
                  ▲
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium font-mono">
                    gtm/feedback
                  </span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarTriggerButton />
      </SidebarHeader>

      <SidebarContent>
        <NavLinks />
      </SidebarContent>
      <SidebarFooter>
        <a
          href="https://vercel.com/new/clone?repository-url=https://github.com/vercel-labs/oss-gtm-feedback&root-directory=apps/www&project-name=gtm-feedback&repository-name=gtm-feedback&integration-ids=oac_3sK3gnG06emjIEVL09jjntDD&skippable-integrations=1&products=%5B%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-kv%22%2C%22protocol%22%3A%22storage%22%7D%2C%7B%22type%22%3A%22integration%22%2C%22integrationSlug%22%3A%22upstash%22%2C%22productSlug%22%3A%22upstash-vector%22%2C%22protocol%22%3A%22storage%22%7D%5D"
          target="_blank"
          rel="noopener noreferrer"
          className="block px-2 mx-auto"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {/** biome-ignore lint/performance/noImgElement: false positive */}
          <img
            src="https://vercel.com/button"
            alt="Deploy with Vercel"
            className="w-auto"
          />
        </a>
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
