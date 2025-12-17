import { format } from "date-fns";
import { Blend, ChartNoAxesGantt, ExternalLink, Globe } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { SalesforceIcon } from "@/components/icons";
import PageWrapper from "@/components/page-wrapper";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { severityIcons, severityLabels } from "@/lib/constants";
import { db } from "@feedback/db";
import { severityEnum } from "@feedback/db/schema";
import type { Severity, SfdcAccount } from "@feedback/db/types";
import { getAccountArr } from "@/lib/queries/arr";
import { getSfdcAccountById } from "@/lib/queries/sfdc";
import { getAccount } from "@/lib/snowflake";
import { cn } from "@/lib/utils";

async function getAccountWithFallback(id: string): Promise<SfdcAccount | null> {
  const dbAccount = await getSfdcAccountById(id);

  if (dbAccount) {
    return dbAccount;
  }

  return await getAccount(id);
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;

  const account = await getAccountWithFallback(id);

  if (!account) {
    notFound();
  }

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.accountId, account.id),
  });

  const description = `${entries.length} feedback entries from ${account.name}`;

  return {
    title: account.name,
    description,
    openGraph: {
      title: account.name,
      description,
      type: "website",
      url: `/accounts/${account.id}`,
      siteName: "gtm/feedback",
      images: [`/og/accounts/${account.id}`],
    },
    twitter: {
      card: "summary_large_image",
      title: account.name,
      description,
      images: [`/og/accounts/${account.id}`],
    },
  };
}

export default async function AccountPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const account = await getAccountWithFallback(id);

  if (!account || account.id == null) {
    notFound();
  }

  const accountArr = await getAccountArr(account.id);

  const entries = await db.query.entries.findMany({
    where: (entries, { eq }) => eq(entries.accountId, account.id),
    with: {
      feedback: true,
      user: true,
    },
    orderBy: (entries, { desc }) => [
      desc(entries.severity),
      desc(entries.createdAt),
    ],
  });

  const numEntries = severityEnum.enumValues.reduce(
    (acc, severity) => {
      acc[severity] = entries.filter(
        (entry) => entry.severity === severity,
      ).length;
      return acc;
    },
    {} as Record<Severity, number>,
  );

  const borderAccentClasses: Record<Severity, string> = {
    high: "border-l-4 border-l-red-400",
    medium: "border-l-4 border-l-amber-400",
    low: "border-l-4 border-l-green-400",
  };

  const reveredSeverityEnum = [...severityEnum.enumValues].reverse();

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        {account.logo && (
          <Image
            unoptimized
            width={75}
            height={75}
            src={account.logo}
            alt={account.name}
            className="mx-auto rounded-lg dark:bg-neutral-800"
          />
        )}
        <h1 className="text-balance text-center font-bold text-6xl dark:text-neutral-50">
          {account.name}
        </h1>
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          <div className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700">
            <Blend className="size-4" />
            <span className="font-medium text-xs">
              {entries.length} entries
            </span>
          </div>
          <div className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700">
            <ChartNoAxesGantt className="size-4" />
            <span className="font-medium text-xs">
              {new Intl.NumberFormat("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
              }).format(accountArr)}
            </span>
          </div>
          {account.website && (
            <Link
              target="_blank"
              href={`https://${account.website}`}
              className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 font-medium text-typography-secondary dark:text-neutral-300 text-xs ring-1 ring-border dark:ring-neutral-700"
            >
              <Globe className="size-4" />
              {account.website}
              <ExternalLink className="size-3" />
            </Link>
          )}
          <Link
            target="_blank"
            href={`https://vercel.lightning.force.com/${account.id}`}
            className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 font-medium text-typography-secondary dark:text-neutral-300 text-xs ring-1 ring-border dark:ring-neutral-700"
          >
            <SalesforceIcon className="size-4" />
            Salesforce
            <ExternalLink className="size-3" />
          </Link>
        </div>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-4xl flex-1 flex-col space-y-3 px-4">
        {reveredSeverityEnum.map((severity) => (
          <Accordion
            type="multiple"
            key={severity}
            defaultValue={[...severityEnum.enumValues]}
          >
            <AccordionItem value={severity} className="py-0">
              <Card
                className={cn(
                  "overflow-y-aut flex flex-1 flex-col gap-0 p-0",
                  borderAccentClasses[severity],
                )}
              >
                <AccordionTrigger
                  showChevron={false}
                  disabled={numEntries[severity] === 0}
                  className="cursor-pointer items-center justify-start gap-2 p-3 py-2 hover:no-underline disabled:opacity-100 [&[data-state=open]>svg]:rotate-0 dark:text-neutral-100"
                >
                  {severityIcons[severity]}
                  <p className="font-medium text-lg">
                    {severityLabels[severity]}
                  </p>
                  <span className="rounded-md bg-muted dark:bg-neutral-800 px-1.5 py-0.5 text-muted-foreground dark:text-neutral-300 text-xs">
                    {numEntries[severity]} entr
                    {numEntries[severity] === 1 ? "y" : "ies"}
                  </span>
                </AccordionTrigger>
                <CardContent className="flex-1 divide-y overflow-y-auto p-0">
                  <AccordionContent className="divide-y py-0">
                    {entries
                      .filter((entry) => entry.severity === severity)
                      .map((entry) => (
                        <Link
                          key={entry.id}
                          className="flex flex-col p-3 hover:bg-muted dark:hover:bg-sidebar-accent"
                          href={`/requests/${entry.feedback.slug}?eid=${entry.id}`}
                        >
                          <div className="flex items-center justify-between gap-3">
                            <h3 className="font-bold text-base dark:text-neutral-100">
                              {entry.feedback.title}
                            </h3>
                            <div className="flex items-center gap-1">
                              <span
                                className={cn(
                                  "ml-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs dark:bg-neutral-800 dark:text-neutral-300",
                                  entry.feedback.status === "open" &&
                                    "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
                                  entry.feedback.status === "shipped" &&
                                    "bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-300",
                                  entry.feedback.status === "deprioritized" &&
                                    "bg-muted text-muted-foreground dark:bg-neutral-800 dark:text-neutral-400",
                                )}
                              >
                                {entry.feedback.status[0].toUpperCase() +
                                  entry.feedback.status.slice(1)}
                              </span>
                            </div>
                          </div>
                          <p className="py-2 text-muted-foreground dark:text-neutral-400 text-xs">
                            {entry.description}
                          </p>
                          <div className="flex items-center gap-2">
                            <Avatar className="size-5">
                              <AvatarImage
                                src={entry.user?.avatar ?? undefined}
                              />
                              <AvatarFallback>
                                {entry.user.name.charAt(0).toUpperCase() || "?"}
                              </AvatarFallback>
                            </Avatar>
                            <p className="text-muted-foreground dark:text-neutral-400 text-xs">
                              {format(new Date(entry.createdAt), "MMM d, yyyy")}
                            </p>
                          </div>
                        </Link>
                      ))}
                  </AccordionContent>
                </CardContent>
              </Card>
            </AccordionItem>
          </Accordion>
        ))}
      </div>
    </PageWrapper>
  );
}
