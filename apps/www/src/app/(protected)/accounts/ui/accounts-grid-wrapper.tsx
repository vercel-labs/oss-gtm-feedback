import { Suspense } from "react";

import { db } from "@feedback/db";
import { getAccountArr } from "@/lib/queries/arr";

import AccountsGrid from "./accounts-grid";

interface Props {
  q: string;
  sort?: string | null;
}

const AccountsGridWrapperUI = async ({ q, sort }: Props) => {
  const accounts = await db.query.sfdcAccounts.findMany({
    where: (sfdcAccounts, { ilike }) => ilike(sfdcAccounts.name, `%${q}%`),
    orderBy: (sfdcAccounts, { desc }) => [desc(sfdcAccounts.name)],
    limit: 35,
    with: { entries: { columns: { id: true } } },
  });

  // Fetch ARR data for each account in parallel
  const accountsWithArr = await Promise.all(
    accounts.map(async (account) => {
      const arr = await getAccountArr(account.id);
      return {
        ...account,
        arr,
        entryCount: account.entries.length,
      };
    }),
  );

  // Apply sorting based on the sort parameter
  const sortedAccounts = [...accountsWithArr];
  if (sort) {
    switch (sort) {
      case "arr-desc":
        sortedAccounts.sort((a, b) => b.arr - a.arr);
        break;
      case "arr-asc":
        sortedAccounts.sort((a, b) => a.arr - b.arr);
        break;
      case "entries-desc":
        sortedAccounts.sort((a, b) => b.entryCount - a.entryCount);
        break;
      case "entries-asc":
        sortedAccounts.sort((a, b) => a.entryCount - b.entryCount);
        break;
      default:
        break;
    }
  }

  return <AccountsGrid accounts={sortedAccounts} />;
};

export default function AccountsGridWrapper(props: Props) {
  const suspenseKey = `${props.q}-${props.sort || "none"}`;

  return (
    <Suspense key={suspenseKey} fallback={null}>
      <AccountsGridWrapperUI {...props} />
    </Suspense>
  );
}
