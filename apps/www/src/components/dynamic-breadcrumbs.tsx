"use client";

import type { UrlObject } from "node:url";
import Link from "next/link";
import { useSelectedLayoutSegments } from "next/navigation";
import { useSession } from "next-auth/react";
import { Fragment } from "react/jsx-runtime";

import { productAreas } from "@/components/nav-links";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { useAccount } from "@/hooks/use-account";
import { useUser } from "@/hooks/use-user";

function toTitle(value: string | null | undefined): string {
  if (!value) return "";
  try {
    value = decodeURIComponent(value);
  } catch (_) {}
  return value
    .replace(/[-_]+/g, " ")
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function DynamicBreadcrumbs() {
  const segments = useSelectedLayoutSegments();
  const { data: session } = useSession();

  // Build crumbs based on the first route segment
  const [root, child] = [segments?.[0] ?? null, segments?.[1] ?? null];

  const { account, loading } = useAccount(
    root === "accounts" && child ? child : null,
  );

  const { user, loading: userLoading } = useUser(
    root === "user" && child ? child : null,
  );

  let items: Array<{ label: string; href?: string }> = [];

  switch (root) {
    case "areas":
      items.push({ label: "Product Areas", href: "/areas" });
      if (child) {
        const area = productAreas.find((p) => p.href === child);
        items.push({ label: area?.name ?? toTitle(child) });
      }
      break;
    case "requests":
      items.push({ label: "Feature Requests", href: "/requests" });
      if (child) items.push({ label: toTitle(child) });
      break;
    case "accounts":
      items.push({ label: "Accounts", href: "/accounts" });
      if (child) {
        if (loading) {
          items.push({ label: "loading-skeleton" });
        } else {
          items.push({ label: account?.name ?? toTitle(child) });
        }
      }
      break;
    case "user":
      items.push({
        label: "Profile",
        href: session?.user?.id ? `/user/${session.user.id}` : "/login",
      });
      if (child) {
        if (userLoading) {
          items.push({ label: "loading-skeleton" });
        } else {
          items.push({ label: user?.name ?? toTitle(child) });
        }
      }
      break;
    case "manage":
      items.push({ label: "Manage", href: "/manage" });
      if (child) {
        // Handle specific manage sub-pages
        switch (child) {
          case "areas":
            items.push({ label: "Areas" });
            break;
          default:
            items.push({ label: toTitle(child) });
        }
      }
      break;
    default:
      items = [];
  }

  if (items.length === 0) {
    items = [{ label: "Home" }];
  }

  return (
    <Breadcrumb>
      <BreadcrumbList>
        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const key = `${item.label}-${idx}`;
          return (
            <Fragment key={key}>
              <BreadcrumbItem
                key={key}
                className={idx === 0 ? "hidden md:block" : undefined}
              >
                {isLast || !item.href ? (
                  <BreadcrumbPage className="truncate">
                    {item.label === "loading-skeleton" ? (
                      <div className="h-4 w-24 animate-pulse rounded bg-muted" />
                    ) : (
                      item.label
                    )}
                  </BreadcrumbPage>
                ) : (
                  <BreadcrumbLink asChild>
                    <Link
                      href={item.href as unknown as UrlObject}
                      className="truncate"
                    >
                      {item.label}
                    </Link>
                  </BreadcrumbLink>
                )}
              </BreadcrumbItem>
              {!isLast ? (
                <BreadcrumbSeparator
                  className={idx === 0 ? "hidden md:block" : undefined}
                />
              ) : null}
            </Fragment>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
