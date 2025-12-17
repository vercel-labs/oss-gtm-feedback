"use client";

import { Blend, ChartNoAxesGantt, GalleryVerticalEnd } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ProductArea } from "@feedback/db/types";
import { formatARR } from "@/lib/format";

interface AreaWithMetrics extends ProductArea {
  feedback: number;
  entries: number;
  arr: number;
}

interface Props {
  areas: AreaWithMetrics[];
}

export default function AreasGrid({ areas }: Props) {
  return (
    <AnimatePresence mode="wait">
      {areas.length === 0 ? (
        <motion.div
          key={`no-results-${areas.length}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="flex-1 p-4 py-8 text-center text-muted-foreground dark:text-neutral-400"
        >
          <p>No areas found</p>
        </motion.div>
      ) : (
        <motion.div
          key="all-areas"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.1 }}
          className="grid flex-1 grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3"
        >
          {areas.map((area, index) => (
            <motion.div
              key={area.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.15,
                delay: Math.min(index * 0.01, 0.1),
              }}
              whileHover={{ scale: 1.05 }}
            >
              <Card className="gap-0 bg-[#fafafa] dark:bg-neutral-900 p-0">
                <CardHeader className="gap-1 p-3">
                  <h3 className="line-clamp-2 font-semibold text-base dark:text-neutral-100">
                    {area.name}
                  </h3>
                  <span className="line-clamp-3 text-balance text-muted-foreground dark:text-neutral-400 text-xs">
                    {area.description}
                  </span>
                </CardHeader>
                <CardContent className="space-y-4 rounded-xl border-neutral-100 dark:border-neutral-800 border-t bg-card px-3 py-4 shadow-[0_-8px_8px_-8px_rgba(0,0,0,0.06)] dark:shadow-none">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-muted-foreground dark:text-neutral-400">
                      <GalleryVerticalEnd className="size-4" />
                      <span className="text-sm">{area.feedback} requests</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground dark:text-neutral-400">
                      <Blend className="size-4" />
                      <span className="text-sm">
                        {area.entries}{" "}
                        {area.entries === 1 ? "entry" : "entries"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground dark:text-neutral-400">
                      <ChartNoAxesGantt className="size-4" />
                      <span className="text-sm">{formatARR(area.arr)}</span>
                    </div>
                  </div>
                  <Link href={`/areas/${area.slug}`} className="cursor-pointer">
                    <Button
                      size="sm"
                      variant="outline"
                      className="w-full cursor-pointer rounded-xl"
                    >
                      View Requests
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
