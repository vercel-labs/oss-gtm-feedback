import { Blend, ChevronDown, GalleryVerticalEnd, Mail } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { EditableAvatar } from "@/components/editable-avatar";
import PageWrapper from "@/components/page-wrapper";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { auth } from "@/lib/auth";
import { SERVER_ENV } from "@/lib/env.server";
import { getFeedbackByCreator } from "@/lib/queries/feedback";
import { getRequestsByCreator } from "@/lib/queries/requests";
import { getUserById } from "@/lib/queries/users";
import { getInitials } from "@/lib/utils";

import { FeedbackList } from "./ui/feedback-list";
import { RequestList } from "./ui/request-list";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const user = await getUserById(id);

  if (user == null) {
    notFound();
  }

  const feedback = await getFeedbackByCreator(id, true);

  return {
    title: user?.name ?? "User",
    description: `${user?.name} • ${feedback.length} feedback`,
    openGraph: {
      title: user?.name ?? "User",
      description: `${user?.name} • ${feedback.length} feedback`,
      type: "website",
      siteName: "gtm/feedback",
    },
  };
}

export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const user = await getUserById(id);

  if (user == null) {
    notFound();
  }

  const [feedback, requests] = await Promise.all([
    getFeedbackByCreator(id, true),
    getRequestsByCreator(id),
  ]);

  const isCurrentUser = session?.user?.id === id;
  const isSystemUserPage = id === SERVER_ENV.SYSTEM_USER_ID;

  return (
    <PageWrapper className="flex flex-col overflow-hidden bg-sidebar dark:bg-[#0a0a0a] pb-4">
      <div className="mx-auto mt-12 w-full max-w-4xl flex-shrink-0 space-y-4 px-4">
        {isCurrentUser ? (
          <EditableAvatar
            userName={user.name}
            currentAvatar={user?.avatar ?? null}
          />
        ) : (
          <Avatar className="mx-auto size-20">
            <AvatarImage src={user?.avatar ?? undefined} />
            <AvatarFallback className="text-2xl">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
        )}
        <h1 className="text-balance text-center font-bold text-6xl dark:text-neutral-50">
          {user.name}
        </h1>
        <div className="flex w-full flex-wrap items-center justify-center gap-2">
          {!isSystemUserPage && (
            <div className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700">
              <Blend className="size-4" />
              <span className="font-medium text-xs">
                {feedback.length} feedback
              </span>
            </div>
          )}
          <div className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700">
            <GalleryVerticalEnd className="size-4" />
            <span className="font-medium text-xs">
              {requests.length} requests
            </span>
          </div>
          <div className="flex select-none items-center gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 ring-1 ring-border dark:ring-neutral-700">
            <Mail className="size-4" />
            <span className="font-medium text-xs">{user.email}</span>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-12 flex min-h-0 w-full max-w-4xl flex-1 flex-col space-y-3 px-4">
        <Accordion
          type="multiple"
          className="space-y-4"
          defaultValue={["feedback", "requests"]}
        >
          {!isSystemUserPage && (
            <AccordionItem value="feedback" className="border-0">
              <AccordionTrigger
                showChevron={false}
                className="group cursor-pointer py-2 text-typography-secondary dark:text-neutral-300 hover:no-underline"
              >
                <div className="flex items-center">
                  <Blend className="size-4" />
                  <p className="mr-4 ml-2 font-medium text-lg dark:text-neutral-100">
                    Feedback
                  </p>
                  <ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180" />
                </div>
              </AccordionTrigger>
              <AccordionContent>
                <FeedbackList feedback={feedback} />
              </AccordionContent>
            </AccordionItem>
          )}
          <AccordionItem value="requests" className="border-0">
            <AccordionTrigger
              showChevron={false}
              className="group cursor-pointer py-2 text-typography-secondary dark:text-neutral-300 hover:no-underline"
            >
              <div className="flex items-center">
                <GalleryVerticalEnd className="size-4" />
                <p className="mr-4 ml-2 font-medium text-lg dark:text-neutral-100">
                  Requests
                </p>
                <ChevronDown className="size-4 transition-transform duration-200 group-data-[state=open]:rotate-180" />
              </div>
            </AccordionTrigger>
            <AccordionContent>
              <RequestList requests={requests} />
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </div>
    </PageWrapper>
  );
}
