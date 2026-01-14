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
import { useProductAreas } from "@/hooks/use-product-areas";
import { cn } from "@/lib/utils";

const baseNavLinks = [
  {
    key: "requests",
    name: "Requests",
    url: "/requests",
    icon: GalleryVerticalEnd,
  },
  {
    key: "accounts",
    name: "Accounts",
    url: "/accounts",
    icon: Building2,
  },
  {
    key: "leaderboard",
    name: "Leaderboard",
    url: "/leaderboard",
    icon: Trophy,
  },
];

interface NavLinksProps {
  showLeaderboard?: boolean;
}

export default function NavLinks({ showLeaderboard = true }: NavLinksProps) {
  const activeSegment = useSelectedLayoutSegment();
  const activeSegments = useSelectedLayoutSegments();
  const { isMobile, setOpenMobile } = useSidebar();
  const { areas } = useProductAreas();

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  const navLinks = baseNavLinks.filter((item) => {
    if (item.key === "leaderboard" && !showLeaderboard) {
      return false;
    }
    return true;
  });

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
                  {areas.map((area) => {
                    // When on /areas/[slug], segments = ["areas", slug]
                    const slugSegment = activeSegments?.[1] ?? null;
                    const isSubActive = slugSegment === area.slug;

                    return (
                      <SidebarMenuSubItem key={area.id}>
                        <SidebarMenuSubButton
                          asChild
                          isActive={isSubActive}
                          className="relative"
                        >
                          <Link
                            href={`/areas/${area.slug}`}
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
