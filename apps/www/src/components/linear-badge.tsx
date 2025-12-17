"use client";

import { LinearIcon } from "@/components/icons";
import { Badge } from "@/components/ui/badge";
import { FormField } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { updateFeedbackLinearUrl } from "@/lib/actions/feedback";
import { getFieldError } from "@/lib/errors";
import { cn } from "@/lib/utils";

import { Modal } from "./ui/modal";

export function LinearBadge({
  linearUrl,
  feedbackId,
}: {
  linearUrl?: string | null;
  feedbackId: string;
}) {
  if (linearUrl) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <a
            target="_blank"
            rel="noopener noreferrer"
            href={linearUrl}
            className="inline-flex cursor-pointer"
          >
            <Badge className="gap-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 px-3 py-2 text-typography-secondary dark:text-neutral-300 text-sm ring-1 ring-border dark:ring-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800">
              <LinearIcon className="size-4" />
              <span className="font-medium text-xs">View Progress</span>
            </Badge>
          </a>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          <p>Open Linear</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Modal
      centerTitle={false}
      title="Add Linear Ticket"
      action={updateFeedbackLinearUrl}
      submitButton="Add Ticket"
      loadingButtonText="Adding..."
      contentClassName="sm:max-w-md"
      trigger={
        <Badge className="cursor-pointer gap-1.5 rounded-full border border-neutral-300 dark:border-neutral-600 border-dashed bg-transparent dark:bg-transparent px-3 py-2 font-medium text-neutral-600 dark:text-neutral-300 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800/50">
          <LinearIcon className="size-4" />
          <span className="font-medium text-xs">Add Linear Ticket</span>
        </Badge>
      }
    >
      {(validationErrors) => (
        <div className="space-y-4 px-4 py-6">
          <input name="feedbackId" type="hidden" value={feedbackId} />
          <FormField error={getFieldError(validationErrors, "linearUrl")}>
            <div className="space-y-2">
              <Label htmlFor="linearUrl">
                Linear URL <span className="text-destructive text-sm">*</span>
              </Label>
              <Input
                required
                id="linearUrl"
                name="linearUrl"
                type="url"
                placeholder="https://linear.app/team/issue/..."
                pattern="https://linear\.app/.*"
                className={cn(
                  getFieldError(validationErrors, "linearUrl") &&
                    "border-destructive",
                )}
              />
              <p className="text-muted-foreground text-xs">
                Link to a Linear ticket to track development progress.
              </p>
            </div>
          </FormField>
        </div>
      )}
    </Modal>
  );
}
