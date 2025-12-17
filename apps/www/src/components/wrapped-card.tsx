"use client";

import Link from "next/link";

import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";

export function WrappedCard() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <div className="rounded-md bg-gradient-to-br from-[#b22222] via-[#ff0000] to-[#006400] p-[2px]">
          <Link
            href="/wrapped"
            className="flex h-12 items-center gap-3 rounded-[calc(0.375rem-2px)] bg-sidebar px-2 transition-all hover:bg-red-600/20"
          >
            <div className="flex size-8 items-center justify-center rounded-lg text-xl">
              🎁
            </div>
            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-semibold">2025 wrapped</span>
              <span className="truncate text-xs">
                see your year in feedback
              </span>
            </div>
          </Link>
        </div>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
