"use client";

import { Blend } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { SfdcAccount } from "@feedback/db/types";
import { formatARR } from "@/lib/format";

interface Props {
  accounts: (SfdcAccount & {
    arr: number;
    entries: { id: string }[];
  })[];
}

export default function AccountsGrid({ accounts }: Props) {
  return (
    <AnimatePresence mode="wait">
      {accounts.length === 0 ? (
        <motion.div
          key={`no-results-${accounts.length}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="flex-1 p-4 py-8 text-center text-muted-foreground"
        >
          <p>No accounts found </p>
        </motion.div>
      ) : (
        <motion.div
          key="all-entries"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
          className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {accounts.map((account, index) => (
            <motion.div
              key={account.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.15,
                delay: Math.min(index * 0.01, 0.1), // Reduced delay and capped
              }}
            >
              <Card className="p-0">
                <CardContent className="space-y-4 p-3">
                  <div className="flex items-center gap-2 text-sm">
                    <Avatar className="size-8 rounded-lg">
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
                    <p className="line-clamp-2 font-medium">{account.name}</p>
                  </div>
                  <div className="flex gap-1">
                    <span className="ml-1 max-w-max rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs">
                      {formatARR(account.arr)}
                    </span>
                    <span className="ml-1 inline-flex max-w-max items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs">
                      <Blend className="size-3" />
                      {account.entries.length}{" "}
                      {account.entries.length === 1 ? "entry" : "entries"}
                    </span>
                  </div>
                  <Link
                    href={`/accounts/${account.id}`}
                    className="cursor-pointer"
                  >
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full cursor-pointer rounded-xl"
                    >
                      View Feedback
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
