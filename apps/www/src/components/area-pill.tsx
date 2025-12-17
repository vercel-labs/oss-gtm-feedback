"use client";

import { XIcon } from "lucide-react";
import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";

import { Badge } from "@/components/ui/badge";
import type { ProductArea } from "@feedback/db/types";
import { cn } from "@/lib/utils";

export const areaColors: Record<string, string> = {
  v0: "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  observability:
    "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  accounts:
    "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  platform:
    "bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  cdn: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  "ci-cd":
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300",
  finfra:
    "bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300",
  compute: "bg-pink-50 text-pink-700 dark:bg-pink-900/30 dark:text-pink-300",
  activation: "bg-teal-50 text-teal-700 dark:bg-teal-900/30 dark:text-teal-300",
  security: "bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300",
  marketplace:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300",
  "ai-enablement":
    "bg-violet-50 text-violet-700 dark:bg-violet-900/30 dark:text-violet-300",
  next: "bg-slate-50 text-slate-700 dark:bg-slate-900/30 dark:text-slate-300",
  domains: "bg-cyan-50 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  dx: "bg-lime-50 text-lime-700 dark:bg-lime-900/30 dark:text-lime-300",
  blob: "bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  nuxt: "bg-sky-50 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300",
  support: "bg-zinc-50 text-zinc-700 dark:bg-zinc-900/30 dark:text-zinc-300",
  microfrontends:
    "bg-fuchsia-50 text-fuchsia-700 dark:bg-fuchsia-900/30 dark:text-fuchsia-300",
  acquisition:
    "bg-stone-50 text-stone-700 dark:bg-stone-900/30 dark:text-stone-300",
  turborepo:
    "bg-neutral-50 text-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-300",
  svelte: "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300",
  flags: "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  pricing:
    "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  nitro:
    "bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
};

export const hoverColors: Record<string, string> = {
  v0: "hover:bg-purple-100 dark:hover:bg-purple-900/40",
  observability: "hover:bg-blue-100 dark:hover:bg-blue-900/40",
  accounts: "hover:bg-green-100 dark:hover:bg-green-900/40",
  platform: "hover:bg-orange-100 dark:hover:bg-orange-900/40",
  cdn: "hover:bg-red-100 dark:hover:bg-red-900/40",
  "ci-cd": "hover:bg-indigo-100 dark:hover:bg-indigo-900/40",
  finfra: "hover:bg-yellow-100 dark:hover:bg-yellow-900/40",
  compute: "hover:bg-pink-100 dark:hover:bg-pink-900/40",
  activation: "hover:bg-teal-100 dark:hover:bg-teal-900/40",
  security: "hover:bg-rose-100 dark:hover:bg-rose-900/40",
  marketplace: "hover:bg-emerald-100 dark:hover:bg-emerald-900/40",
  "ai-enablement": "hover:bg-violet-100 dark:hover:bg-violet-900/40",
  next: "hover:bg-slate-100 dark:hover:bg-slate-900/40",
  domains: "hover:bg-cyan-100 dark:hover:bg-cyan-900/40",
  dx: "hover:bg-lime-100 dark:hover:bg-lime-900/40",
  blob: "hover:bg-amber-100 dark:hover:bg-amber-900/40",
  nuxt: "hover:bg-sky-100 dark:hover:bg-sky-900/40",
  support: "hover:bg-zinc-100 dark:hover:bg-zinc-900/40",
  microfrontends: "hover:bg-fuchsia-100 dark:hover:bg-fuchsia-900/40",
  acquisition: "hover:bg-stone-100 dark:hover:bg-stone-900/40",
  turborepo: "hover:bg-neutral-100 dark:hover:bg-neutral-900/40",
  svelte: "hover:bg-red-100 dark:hover:bg-red-900/40",
  flags: "hover:bg-blue-100 dark:hover:bg-blue-900/40",
  pricing: "hover:bg-green-100 dark:hover:bg-green-900/40",
  nitro: "hover:bg-purple-100 dark:hover:bg-purple-900/40",
};

type BadgeProps = ComponentProps<typeof Badge>;

interface ProductAreaPillProps extends BadgeProps {
  area: Pick<ProductArea, "id" | "name" | "slug">;
  variant?: "default" | "secondary" | "outline";
  size?: "default" | "sm" | "lg";
  className?: string;
  onRemove?: (event: MouseEvent<HTMLSpanElement>) => void;
  isLink?: boolean;
  disableRemove?: boolean;
}

export function ProductAreaPill({
  area,
  variant = "secondary",
  size = "default",
  className,
  onRemove,
  disableRemove = false,
  isLink = true,
  "aria-label": ariaLabel,
  ...badgeProps
}: ProductAreaPillProps) {
  const bgClass =
    areaColors[area.slug] ||
    "bg-neutral-50 text-neutral-700 dark:bg-neutral-900/30 dark:text-neutral-300";
  const hoverClass =
    hoverColors[area.slug] ||
    "hover:bg-neutral-100 dark:hover:bg-neutral-900/40";
  const removable = typeof onRemove === "function" && !disableRemove;

  const badge = (
    <Badge
      variant={variant}
      aria-label={ariaLabel ?? `Product area: ${area.name}`}
      className={cn(
        bgClass,
        isLink && hoverClass,
        "rounded-full border-0 font-medium",
        size === "sm" && "px-2 py-0.5 text-xs",
        size === "lg" && "px-3 py-1 text-sm",
        className,
      )}
      {...(onRemove && {
        onClick: (event) => {
          event.preventDefault();
          event.stopPropagation();
          onRemove(event);
        },
      })}
      {...badgeProps}
    >
      <span>{area.name}</span>
      {removable ? (
        <div
          className={cn(
            "inline-flex items-center justify-center rounded-full border border-transparent p-0 text-current/80 outline-none transition-[color,box-shadow] hover:text-current focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50",
            size === "sm" ? "size-4" : "size-5",
          )}
        >
          <XIcon
            size={size === "sm" ? 12 : 14}
            aria-hidden="true"
            className="text-current"
          />
        </div>
      ) : null}
    </Badge>
  );

  if (!isLink) {
    return badge;
  }

  return <Link href={`/areas/${area.slug}`}>{badge}</Link>;
}
