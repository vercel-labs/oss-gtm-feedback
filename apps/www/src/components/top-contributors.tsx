import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getTopSubmitters } from "@/lib/queries/feedback";
import { getInitials } from "@/lib/utils";

export async function TopContributors() {
  const topSubmitters = await getTopSubmitters();

  return (
    <table className="w-full table-fixed divide-y divide-border">
      <thead className="bg-muted/50">
        <tr>
          <th
            scope="col"
            className="px-4 py-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider"
          >
            Submitter
          </th>
          <th
            scope="col"
            className="px-4 py-3 text-right font-medium text-muted-foreground text-xs uppercase tracking-wider"
          >
            Count
          </th>
        </tr>
      </thead>

      <tbody className="divide-y divide-border">
        {topSubmitters?.map((submitter) => (
          <tr
            key={submitter.id}
            className="transition-colors hover:bg-muted/50"
          >
            <td className="whitespace-nowrap px-4 py-3 text-sm">
              <Link
                href={`/user/${submitter.id}`}
                className="-m-1 flex cursor-pointer items-center rounded-md p-1 transition-colors hover:bg-muted/50"
              >
                <Avatar className="mr-2 size-6">
                  <AvatarImage src={submitter.avatar ?? undefined} />
                  <AvatarFallback className="bg-gray-500 text-white text-xs">
                    {getInitials(submitter.name)}
                  </AvatarFallback>
                </Avatar>

                <div>
                  <div className="font-medium hover:underline">
                    {submitter.name}
                  </div>
                  <div className="text-muted-foreground text-xs hover:underline">
                    {submitter.email}
                  </div>
                </div>
              </Link>
            </td>

            <td className="whitespace-nowrap px-4 py-3 text-right font-medium text-sm">
              {submitter.entries}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function TopContributorsSkeleton() {
  return (
    <div className="grid w-full animate-pulse grid-cols-1 gap-2">
      <div className="flex justify-between bg-muted/50">
        <div className="px-4 py-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider">
          Submitter
        </div>
        <div className="px-4 py-3 text-left font-medium text-muted-foreground text-xs uppercase tracking-wider">
          Count
        </div>
      </div>

      {/* Repeat 5 times to simulate loading rows */}
      {[1, 2, 3, 4, 5].map((v) => (
        <span key={v} className="h-10 rounded bg-black/5"></span>
      ))}
    </div>
  );
}
