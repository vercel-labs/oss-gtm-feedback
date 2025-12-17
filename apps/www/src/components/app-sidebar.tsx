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
import { WrappedCard } from "./wrapped-card";
import { Button } from "./ui/button";

function SidebarTriggerButton() {
  const { setModalState, setFormState } = useSharedQueryStates();

  return (
    <Button
      type="button"
      className="w-full cursor-pointer gap-2 rounded-full shadow-lg bg-black hover:bg-neutral-900 dark:bg-neutral-800 dark:hover:bg-neutral-700 text-white"
      onClick={() => {
        setModalState("open");
        setFormState("entry");
      }}
    >
      <span className="flex items-center">Add Feedback</span>
      <kbd className="inline-flex h-5 max-h-full items-center rounded bg-white/10 dark:bg-transparent px-1.5 font-[inherit] font-medium text-[0.625rem] text-white ring-1 ring-white/10 dark:ring-white/20 ring-inset">
        ⌘ N
      </kbd>
    </Button>
  );
}

interface AppSidebarProps extends ComponentProps<typeof Sidebar> {
  showWrapped?: boolean;
}

export function AppSidebar({ showWrapped, ...props }: AppSidebarProps) {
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
        {showWrapped && <WrappedCard />}
        <NavUser />
      </SidebarFooter>
    </Sidebar>
  );
}
