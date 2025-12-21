import { format } from "date-fns";
import Image from "next/image";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { Feedback } from "@feedback/db/types";
import { formatARR } from "@/lib/format";
import { getAreasForRequest } from "@/lib/queries/areas";
import { getFeedbackArr } from "@/lib/queries/arr";
import { getRecentFeedback } from "@/lib/queries/feedback";
import { getRequestBySlugOrId } from "@/lib/queries/requests";
import { getSfdcAccountById } from "@/lib/queries/sfdc";
import { getUserById } from "@/lib/queries/users";
import { cn } from "@/lib/utils";

async function FeedbackItem({ feedback }: { feedback: Feedback }) {
  const [request, account, user] = await Promise.all([
    getRequestBySlugOrId({ id: feedback.requestId }),
    getSfdcAccountById(feedback.accountId),
    getUserById(feedback.creator),
  ]);

  if (!account || !request || !user) {
    return null;
  }

  const [areas, feedbackArr] = await Promise.all([
    getAreasForRequest(request.areaIds),
    getFeedbackArr(feedback.id),
  ]);

  return (
    <li
      className={cn("border-l-4 px-4 py-3", {
        "border-l-red-500": feedback.severity === "high",
        "border-l-orange-400": feedback.severity === "medium",
        "border-l-green-400": feedback.severity === "low",
      })}
    >
      <div className="flex items-center justify-between">
        <div className="text-muted-foreground">
          {account && (
            <Link
              href={`/accounts/${account.id}`}
              className="inline-flex items-center gap-2 text-sm hover:underline"
            >
              <Avatar className="size-5">
                {account.logo && (
                  <AvatarImage
                    src={account.logo}
                    alt={`${account.name} logo`}
                  />
                )}
                <AvatarFallback className="font-medium text-xs">
                  {account.name?.charAt(0).toUpperCase() ?? "?"}
                </AvatarFallback>
              </Avatar>
              {account.name}
              {" • "}
              {formatARR(feedbackArr)}
            </Link>
          )}
        </div>
        <div className="text-right text-muted-foreground text-xs">
          {feedback.createdAt
            ? format(new Date(feedback.createdAt), "MMM d, yyyy")
            : "N/A"}
        </div>
      </div>

      <Link
        href={`/requests/${request.slug}`}
        className="block py-1 font-bold text-lg"
      >
        {request.title}
      </Link>

      <p className="py-2 text-muted-foreground text-xs">
        {feedback.description}
      </p>

      <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
        {request.areaIds && (
          <ul className="flex flex-wrap gap-2">
            <span className="sr-only">Product Areas</span>
            {areas.map((area) => (
              <li
                key={area.id}
                className="rounded-full bg-muted px-2 py-1 text-muted-foreground text-xs"
              >
                {area.name}
              </li>
            ))}
          </ul>
        )}

        <Link
          href={`/user/${user.id}`}
          className="flex items-center gap-1 text-muted-foreground text-sm hover:underline"
        >
          {user.avatar != null && (
            <Image
              className="inline-block rounded-full"
              src={user.avatar}
              alt="user avatar"
              width={15}
              height={15}
            />
          )}
          {user.name}
        </Link>
      </div>
    </li>
  );
}

export async function RecentFeedbackTable() {
  const feedback = await getRecentFeedback();

  if (!feedback) return null;

  return (
    <ul className="divide-y text-base">
      {feedback.map((fb) => (
        <FeedbackItem
          feedback={fb}
          key={fb.id || `feedback-${Math.random()}`}
        />
      ))}
    </ul>
  );
}

export function RecentFeedbackTableSkeleton() {
  return (
    <div className="grid animate-pulse grid-cols-1">
      {/* Repeat 5 times to simulate loading rows */}
      {[1, 2, 3, 4, 5].map((v) => (
        <span
          key={v}
          className="h-30 border-b border-b-black/20 border-l-4 border-l-black/50 bg-black/5"
        ></span>
      ))}
    </div>
  );
}
