"use client";

import type { ReactNode } from "react";

import {
  LinearIcon,
  NeonIcon,
  SlackIcon,
  SnowflakeIcon,
  VercelIcon,
} from "@/components/icons";
import { Badge } from "@/components/ui/badge";

interface ServiceLink {
  name: string;
  href: string;
  icon: ReactNode;
}

export function AdminServiceLinks() {
  const serviceLinks: ServiceLink[] = [
    {
      name: "Neon",
      href: "https://console.neon.tech/app/projects/floral-frog-71761518",
      icon: <NeonIcon className="size-4" />,
    },
    {
      name: "Vercel",
      href: "https://vercel.com/vercel-se-team/feedback",
      icon: <VercelIcon className="size-4" />,
    },
    {
      name: "Snowflake",
      href: "https://app.snowflake.com/kzympaw/mozartvercel/#/data/databases/DWH_PROD/schemas/ANALYTICS/table/ACCOUNTS",
      icon: <SnowflakeIcon className="size-4" />,
    },
    {
      name: "Linear",
      href: "https://linear.app/vercel/team/FE/view/gtm-feedback-a12389dead00",
      icon: <LinearIcon className="size-4" />,
    },
    {
      name: "Slack",
      href: "https://vercel.slack.com/archives/C094FVBAVLH",
      icon: <SlackIcon className="size-4" />,
    },
  ];

  return (
    <div className="flex flex-wrap gap-3">
      {serviceLinks.map((service) => (
        <a
          key={service.name}
          href={service.href}
          target="_blank"
          rel="noopener noreferrer"
          className="transition-opacity hover:opacity-75"
        >
          <Badge className="rounded-full border-0 bg-neutral-100 dark:bg-neutral-800 px-3 py-1 font-medium text-neutral-800 dark:text-neutral-100 text-sm hover:bg-neutral-200 dark:hover:bg-neutral-700">
            {service.icon}
            <span className="ml-2">{service.name}</span>
          </Badge>
        </a>
      ))}
    </div>
  );
}
