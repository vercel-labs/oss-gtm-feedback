"use client";

import { useState } from "react";
import { toast } from "sonner";

import { SlackIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import type { ProductArea } from "@feedback/db/types";

import { EditAreaDialog } from "./edit-area-dialog";

interface AreasTableProps {
  areas: ProductArea[];
}

export function AreasTable({ areas }: AreasTableProps) {
  const [editingArea, setEditingArea] = useState<ProductArea | null>(null);

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    toast.success(`${label} Copied`);
  };

  if (areas.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-8">
        <div className="text-center">
          <h3 className="font-medium text-lg">No areas yet</h3>
          <p className="mt-2 text-muted-foreground text-sm">
            Create your first product area using the form above.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border bg-card">
        <div className="border-b px-6 py-4">
          <h2 className="font-semibold text-lg">Existing Areas</h2>
          <p className="text-muted-foreground text-sm">
            Manage and edit product areas
          </p>
        </div>

        <div className="divide-y">
          {areas.map((area) => (
            <div
              key={area.id}
              className="flex items-center justify-between p-6"
            >
              <div className="flex-1 space-y-1">
                <div className="flex items-baseline gap-2">
                  <h3 className="font-medium">{area.name}</h3>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(area.slug, "Slug")}
                    className="cursor-pointer font-mono text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {area.slug}
                  </button>
                  <span className="text-[11px] text-muted-foreground">•</span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(area.id, "ID")}
                    className="cursor-pointer font-mono text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {area.id}
                  </button>
                </div>
                <p className="text-muted-foreground text-sm">
                  {area.description}
                </p>
                {area.firehoseChannel && (
                  <div className="flex items-center gap-1">
                    <a
                      href={`https://app.slack.com/client/T0CAQ00TU/${area.firehoseChannel}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 rounded bg-neutral-100 px-1.5 py-0.5 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700"
                    >
                      <SlackIcon className="size-3" />
                      <span className="font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
                        #firehose-{area.slug}
                      </span>
                    </a>
                  </div>
                )}
              </div>

              <div className="ml-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingArea(area)}
                >
                  Edit
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <EditAreaDialog
        area={editingArea}
        open={!!editingArea}
        onOpenChange={(open) => !open && setEditingArea(null)}
      />
    </>
  );
}
