import type { ComponentType, SVGProps } from "react";

import {
  GongIcon,
  NotionIcon,
  SalesforceIcon,
  SlackIcon,
  V0Icon,
  VercelIcon,
  ZoomIcon,
} from "@/components/icons";

type IconComponent = ComponentType<SVGProps<SVGSVGElement>>;

const DOMAIN_ICONS: Record<string, IconComponent> = {
  "slack.com": SlackIcon,
  "zoom.us": ZoomIcon,
  "zoom.com": ZoomIcon,
  "salesforce.com": SalesforceIcon,
  "force.com": SalesforceIcon,
  "gong.io": GongIcon,
  "gong.com": GongIcon,
  "notion.so": NotionIcon,
  "notion.com": NotionIcon,
  "vercel.com": VercelIcon,
  "vercel.app": VercelIcon,
  "v0.app": V0Icon,
  "v0.dev": V0Icon,
};

/**
 * Get the appropriate icon component for a given URL based on its domain.
 * Returns null if no matching icon is found.
 */
export function getDomainIcon(url: string): IconComponent | null {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase();

    if (DOMAIN_ICONS[hostname]) {
      return DOMAIN_ICONS[hostname];
    }

    for (const domain in DOMAIN_ICONS) {
      if (hostname.endsWith(`.${domain}`) || hostname === domain) {
        return DOMAIN_ICONS[domain];
      }
    }

    return null;
  } catch {
    return null;
  }
}

/**
 * Get a clean domain label for display purposes.
 * Removes protocol, www, excessive subdomains, and paths.
 * Special handling for Vercel and v0 domains.
 * Examples:
 * - https://www.notion.so/page -> notion.so
 * - https://vercel.slack.com/messages -> vercel.slack.com
 * - https://app.gong.io/calls/123 -> app.gong.io
 * - https://lightning.force.com/setup -> lightning.force.com
 * - https://www.vercel.com/docs -> vercel.com/docs
 * - https://v0.dev/docs -> v0.app/docs
 * - https://v0.app/chat -> v0.app
 */
export function getCleanDomainLabel(url: string): string {
  try {
    const urlObj = new URL(url);
    let hostname = urlObj.hostname.toLowerCase();
    const pathname = urlObj.pathname.toLowerCase();

    // Remove www prefix
    if (hostname.startsWith("www.")) {
      hostname = hostname.substring(4);
    }

    // Special handling for Vercel domains
    if (hostname.endsWith("vercel.com")) {
      if (pathname.startsWith("/docs")) {
        return "vercel.com/docs";
      }
      if (pathname.startsWith("/guides")) {
        return "vercel.com/guides";
      }
    }

    if (hostname === "v0.app" || hostname === "v0.dev") {
      if (pathname.startsWith("/docs")) {
        return "v0.app/docs";
      }
      return "v0.app";
    }

    const parts = hostname.split(".");

    // If it's just the apex domain (e.g., notion.so, slack.com)
    if (parts.length <= 2) {
      return hostname;
    }

    // For subdomains, keep only one meaningful subdomain + apex domain
    // Check if the last two parts match any of our known domains
    const apexDomain = parts.slice(-2).join(".");
    if (DOMAIN_ICONS[apexDomain]) {
      // Keep one subdomain + apex domain (e.g., vercel.slack.com, app.gong.io)
      return parts.slice(-3).join(".");
    }

    // For unknown domains, just show the last two parts (subdomain.domain.com)
    return parts.slice(-2).join(".");
  } catch {
    // Fallback to original URL if parsing fails
    return url;
  }
}
