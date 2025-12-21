"use client";

import { Rocket } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { TopSubmitter } from "@/lib/queries/requests";
import { getInitials } from "@/lib/utils";

interface Props {
  children: React.ReactNode;
  submitters: TopSubmitter[];
}

export default function RecentTopSubmitters({ children, submitters }: Props) {
  const [open, setOpen] = useState(false);

  const getRankDisplay = (index: number) => {
    switch (index) {
      case 0:
        return "🥇";
      case 1:
        return "🥈";
      case 2:
        return "🥉";
      default:
        return index + 1;
    }
  };

  const isTopThree = (index: number) => index < 3;

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <div className="mx-auto max-w-max rounded-full bg-gradient-to-r from-gray-500/40 via-gray-300/60 to-gray-500/40 p-[1px] shadow-[0_0_60px_rgba(0,0,0,0.6),0_0_100px_rgba(255,255,255,0.1)] transition-all duration-300 hover:scale-[1.02] hover:from-gray-400/50 hover:via-gray-200/70 hover:to-gray-400/50 hover:shadow-[0_0_80px_rgba(0,0,0,0.7),0_0_120px_rgba(255,255,255,0.15)] active:scale-[0.98]">
          <Button className="flex w-max cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#1a1a1a] via-[#252525] to-[#1a1a1a] p-6 backdrop-blur-xl transition-all duration-300 before:absolute before:inset-0 before:rounded-full before:bg-gradient-to-r before:from-transparent before:via-white/5 before:to-transparent before:opacity-100 before:transition-opacity before:duration-300">
            <div className="relative flex w-full items-center justify-between gap-12">
              <div className="flex items-center gap-1 text-white/90">
                <Rocket className="size-4 animate-pulse" />
                <p className="font-medium text-sm">Top Submitters</p>
              </div>
              {children}
            </div>
          </Button>
        </div>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Rocket className="size-4" />
            Top Submitters
          </SheetTitle>
          <SheetDescription>
            Top 20 users with the most feedback submissions in the last 30 days
          </SheetDescription>
        </SheetHeader>
        <ScrollArea className="h-[calc(100vh-180px)] pr-4">
          {submitters.length === 0 ? (
            <div className="py-8 text-center text-muted-foreground">
              No submissions in the last 30 days
            </div>
          ) : (
            <div className="space-y-1">
              {submitters.map((submitter, index) => (
                <Link
                  key={submitter.id}
                  href={`/user/${submitter.id}`}
                  className={`mx-1 flex items-center gap-3 rounded-lg transition-colors ${
                    isTopThree(index)
                      ? "border border-amber-200/30 bg-gradient-to-r from-amber-50/50 to-yellow-50/50 p-2 hover:from-amber-100/50 hover:to-yellow-100/50"
                      : "p-2 hover:bg-muted/50"
                  }`}
                >
                  <div
                    className={`w-6 text-right font-medium ${
                      isTopThree(index)
                        ? "text-lg"
                        : "text-muted-foreground text-sm"
                    }`}
                  >
                    {getRankDisplay(index)}
                  </div>
                  <Avatar className="size-8">
                    <AvatarImage src={submitter.avatar ?? undefined} />
                    <AvatarFallback className="bg-gray-500 text-white text-xs">
                      {getInitials(submitter.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate font-medium text-sm">
                        {submitter.name}
                      </p>
                      <span className="shrink-0 text-muted-foreground text-xs">
                        {submitter.feedbackCount}{" "}
                        {submitter.feedbackCount === 1
                          ? "feedback"
                          : "feedback"}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
