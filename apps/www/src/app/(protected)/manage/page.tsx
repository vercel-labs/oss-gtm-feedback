import { AdminServiceLinks } from "@/components/admin-service-links";
import { SalesforceSync } from "@/components/salesforce-sync";
import { Button } from "@/components/ui/button";

export default async function ManagePage() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-col gap-6 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-semibold text-2xl tracking-tight dark:text-neutral-50">
              Manage
            </h1>
            <p className="text-muted-foreground dark:text-neutral-400 text-sm">
              Admin tools for GTM Feedback
            </p>
          </div>
        </div>

        <AdminServiceLinks />

        <div className="space-y-4">
          <div>
            <h2 className="font-semibold text-xl tracking-tight dark:text-neutral-100">
              Tools
            </h2>
            <p className="text-muted-foreground dark:text-neutral-400 text-sm">
              Additional management tools
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <SalesforceSync />

            <div className="rounded-lg border border-border dark:border-neutral-700 p-6 transition-colors hover:bg-muted/50 dark:hover:bg-neutral-800/50">
              <h3 className="font-medium text-lg dark:text-neutral-100">
                Product Areas
              </h3>
              <p className="mt-2 text-muted-foreground dark:text-neutral-400 text-sm">
                Create and manage product areas for feedback categorization
              </p>
              <div className="mt-4">
                <Button variant="outline" size="sm" asChild>
                  <a href="/manage/areas">Manage Areas</a>
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border dark:border-neutral-700 p-6 transition-colors hover:bg-muted/50 dark:hover:bg-neutral-800/50">
              <h3 className="font-medium text-lg dark:text-neutral-100">
                Related Feedback
              </h3>
              <p className="mt-2 text-muted-foreground dark:text-neutral-400 text-sm">
                Review and accept AI-suggested related feedback matches
              </p>
              <div className="mt-4">
                <Button variant="outline" size="sm" asChild>
                  <a href="/manage/related-feedback-review">
                    Review Related Feedback
                  </a>
                </Button>
              </div>
            </div>

            <div className="rounded-lg border border-border dark:border-neutral-700 p-6">
              <h3 className="font-medium text-lg dark:text-neutral-100">
                Duplicates
              </h3>
              <p className="mt-2 text-muted-foreground dark:text-neutral-400 text-sm">
                Find and manage duplicate feedback items
              </p>
              <div className="mt-4">
                <span className="rounded-md bg-muted dark:bg-neutral-800 px-2 py-1 text-muted-foreground dark:text-neutral-300 text-xs">
                  Coming soon
                </span>
              </div>
            </div>

            <div className="rounded-lg border border-border dark:border-neutral-700 p-6">
              <h3 className="font-medium text-lg dark:text-neutral-100">
                Recent Ships
              </h3>
              <p className="mt-2 text-muted-foreground dark:text-neutral-400 text-sm">
                View feedback with recently shipped Linear tickets
              </p>
              <div className="mt-4">
                <span className="rounded-md bg-muted dark:bg-neutral-800 px-2 py-1 text-muted-foreground dark:text-neutral-300 text-xs">
                  Coming soon
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
