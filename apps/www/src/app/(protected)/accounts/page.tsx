import type { Metadata } from "next";
import type { SearchParams } from "nuqs/server";
import { Suspense } from "react";

import PageWrapper from "@/components/page-wrapper";

import { loadSearchParams } from "./search-params";
import AccountsGridWrapper from "./ui/accounts-grid-wrapper";
import { FilterAccounts } from "./ui/filter-accounts";
import SearchAccountsInput from "./ui/search-accounts-input";

export const metadata: Metadata = {
  title: "Customer Accounts",
  description:
    "Explore customer accounts and their feedback contributions with revenue impact analysis",
  openGraph: {
    title: "Customer Accounts",
    description:
      "Explore customer accounts and their feedback contributions with revenue impact analysis",
    type: "website",
    url: "/accounts",
    siteName: "gtm/feedback",
    images: ["/og/accounts"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Customer Accounts",
    description:
      "Explore customer accounts and their feedback contributions with revenue impact analysis",
    images: ["/og/accounts"],
  },
};

interface Props {
  searchParams: Promise<SearchParams>;
}

async function AccountsContent({ searchParams }: Props) {
  const possibleParamas = await loadSearchParams(searchParams);

  return (
    <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1 flex-col space-y-3">
      <div className="mx-auto flex items-center gap-3 px-4">
        <SearchAccountsInput />
        <FilterAccounts />
      </div>
      <AccountsGridWrapper {...possibleParamas} />
    </div>
  );
}

export default function AccountsPage({ searchParams }: Props) {
  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        <h1 className="text-center font-bold text-6xl dark:text-neutral-50">
          Accounts
        </h1>
        <p className="text-balance text-center text-muted-foreground dark:text-neutral-400">
          Browse accounts with feedback entries and search for others in
          Salesforce.
        </p>
      </div>
      <Suspense
        fallback={
          <div className="mx-auto mt-12 flex min-h-0 w-full max-w-6xl flex-1" />
        }
      >
        <AccountsContent searchParams={searchParams} />
      </Suspense>
    </PageWrapper>
  );
}
