"use client";

import { Database, RefreshCw } from "lucide-react";
import { useAction } from "next-safe-action/hooks";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { syncSalesforceData } from "@/lib/actions/workflows";

export function SalesforceSync() {
  const { execute, isPending } = useAction(syncSalesforceData, {
    onSuccess: ({ data }) => {
      toast.success("Syncing Salesforce", {
        description: data.data.runId,
        duration: 5000,
      });
    },
    onError: ({ error }) => {
      toast.error("Failed to start Salesforce sync", {
        description: error.serverError || "Unknown error occurred",
        duration: 5000,
      });
    },
  });

  const handleSync = () => {
    execute({});
  };

  return (
    <div className="rounded-lg border border-border dark:border-neutral-700 p-6 transition-colors hover:bg-muted/50 dark:hover:bg-neutral-800/50">
      <div className="flex items-start gap-3">
        <div className="flex-1">
          <h3 className="font-medium text-lg dark:text-neutral-100">
            Sync Salesforce
          </h3>
          <p className="mt-2 text-muted-foreground dark:text-neutral-400 text-sm">
            Manually trigger the Salesforce data synchronization workflow to
            update accounts and opportunities
          </p>
          <div className="mt-4">
            <Button
              onClick={handleSync}
              disabled={isPending}
              variant="outline"
              size="sm"
              className="gap-2"
            >
              {isPending ? (
                <RefreshCw className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
              {isPending ? "Syncing..." : "Sync Now"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
