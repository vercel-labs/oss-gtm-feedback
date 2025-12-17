"use client";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ThemesListProps } from "@/lib/area-insights/schema";

export function ThemesList({ themes }: ThemesListProps) {
  if (themes.length === 0) return null;

  const totalRequests = themes.reduce((sum, t) => sum + t.count, 0);

  return (
    <div className="rounded-lg border bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b px-4 py-2.5">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          Themes
        </span>
        <span className="text-[11px] text-muted-foreground">
          {themes.length} themes · {totalRequests} requests
        </span>
      </div>

      {/* Themes accordion */}
      <Accordion type="multiple" className="divide-y">
        {themes.map((theme, index) => (
          <AccordionItem
            key={theme.name}
            value={theme.name}
            className="border-b-0"
          >
            <AccordionTrigger className="px-4 py-2.5 hover:no-underline hover:bg-muted rounded-none">
              <div className="flex flex-1 items-center justify-between pr-2">
                <div className="flex items-center gap-3">
                  <span className="text-xs text-muted-foreground">
                    {index + 1}.
                  </span>
                  <span className="text-sm">{theme.name}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {theme.count} {theme.count === 1 ? "request" : "requests"}
                </span>
              </div>
            </AccordionTrigger>
            <AccordionContent className="pb-3">
              <div className="space-y-1 pl-10 pr-4">
                {theme.exampleRequests?.length ? (
                  theme.exampleRequests.map((request) => (
                    <a
                      key={request.slug}
                      href={`/requests/${request.slug}`}
                      className="block rounded px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      {request.title}
                    </a>
                  ))
                ) : (
                  <p className="px-2 py-1.5 text-xs text-muted-foreground">
                    No example requests available
                  </p>
                )}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
