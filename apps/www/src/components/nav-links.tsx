"use client";

import type { UrlObject } from "node:url";
import {
  Building2,
  ChevronRight,
  Component,
  GalleryVerticalEnd,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import {
  useSelectedLayoutSegment,
  useSelectedLayoutSegments,
} from "next/navigation";

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  SidebarGroup,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

const navLinks = [
  {
    name: "Requests",
    url: "/requests",
    icon: GalleryVerticalEnd,
  },
  {
    name: "Accounts",
    url: "/accounts",
    icon: Building2,
  },
  {
    name: "Leaderboard",
    url: "/leaderboard",
    icon: Trophy,
  },
];

export const productAreas = [
  { name: "v0", href: "v0" },
  { name: "Observability", href: "observability" },
  { name: "Accounts", href: "accounts" },
  { name: "Platform", href: "platform" },
  { name: "CDN", href: "cdn" },
  { name: "CI/CD", href: "ci-cd" },
  { name: "Finfra / Monetization", href: "finfra" },
  { name: "Compute", href: "compute" },
  { name: "Activation", href: "activation" },
  { name: "Security", href: "security" },
  { name: "Marketplace", href: "marketplace" },
  { name: "AI Enablement", href: "ai-enablement" },
  { name: "Next.js", href: "next" },
  { name: "Domains", href: "domains" },
  { name: "DX/Docs", href: "dx" },
  { name: "Blob", href: "blob" },
  { name: "Nuxt", href: "nuxt" },
  { name: "Support", href: "support" },
  { name: "Microfrontends", href: "microfrontends" },
  { name: "Acquisition", href: "acquisition" },
  { name: "Turborepo", href: "turborepo" },
  { name: "Svelte", href: "svelte" },
  { name: "Flags", href: "flags" },
  { name: "Pricing", href: "pricing" },
  { name: "Nitro", href: "nitro" },
];
export default function NavLinks() {
  const activeSegment = useSelectedLayoutSegment();
  const activeSegments = useSelectedLayoutSegments();
  const { isMobile, setOpenMobile } = useSidebar();

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarMenu>
        {navLinks.map((item) => {
          const itemSegment = item.url === "/" ? null : item.url.slice(1);
          const isActive = itemSegment === activeSegment;
          return (
            <SidebarMenuItem key={item.name}>
              <SidebarMenuButton asChild isActive={isActive}>
                <Link
                  href={item.url as unknown as UrlObject}
                  onClick={handleLinkClick}
                >
                  <item.icon />
                  <span>{item.name}</span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
        <Collapsible defaultOpen={activeSegment === "areas"}>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              tooltip="Product Areas"
              isActive={activeSegment === "areas"}
            >
              <Link href="/areas" onClick={handleLinkClick}>
                <Component />
                <span>Product Areas</span>
              </Link>
            </SidebarMenuButton>
            <CollapsibleTrigger asChild>
              <SidebarMenuAction className="data-[state=open]:rotate-90">
                <ChevronRight />
                <span className="sr-only">Toggle</span>
              </SidebarMenuAction>
            </CollapsibleTrigger>
            <CollapsibleContent>
              <ScrollArea className="h-[65vh]">
                <SidebarMenuSub>
                  {productAreas.map((area) => {
                    // When on /areas/[slug], segments = ["areas", slug]
                    const slugSegment = activeSegments?.[1] ?? null;
                    const isSubActive = slugSegment === area.href;

                    return (
                      <SidebarMenuSubItem key={area.name}>
                        <SidebarMenuSubButton
                          asChild
                          isActive={isSubActive}
                          className="relative"
                        >
                          <Link
                            href={`/areas/${area.href}`}
                            className="flex items-center gap-2"
                            onClick={handleLinkClick}
                          >
                            <span
                              aria-hidden
                              className={cn(
                                "size-1.5 rounded-full",
                                isSubActive
                                  ? "bg-sidebar-primary"
                                  : "bg-muted-foreground/30",
                              )}
                            />
                            <span>{area.name}</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    );
                  })}
                </SidebarMenuSub>
              </ScrollArea>
            </CollapsibleContent>
          </SidebarMenuItem>
        </Collapsible>
      </SidebarMenu>
    </SidebarGroup>
  );
}
