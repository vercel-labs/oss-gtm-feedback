"use client";

import { useAction } from "next-safe-action/hooks";
import { useEffect } from "react";

import { SlackIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { FormField } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateArea } from "@/lib/actions/areas";
import type { ProductArea } from "@feedback/db/types";
import { getFieldError } from "@/lib/errors";

interface EditAreaDialogProps {
  area: ProductArea | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditAreaDialog({
  area,
  open,
  onOpenChange,
}: EditAreaDialogProps) {
  const {
    execute: updateAction,
    result: updateResult,
    isPending: updatePending,
  } = useAction(updateArea);

  // Close modal when update is successful
  useEffect(() => {
    if (updateResult?.data?.success) {
      onOpenChange(false);
    }
  }, [updateResult?.data?.success, onOpenChange]);

  if (!area) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md p-6">
        <DialogHeader>
          <DialogTitle>Edit Area</DialogTitle>
          <DialogDescription>
            Update the area information or delete it if no longer needed.
          </DialogDescription>
        </DialogHeader>

        <form action={updateAction} className="space-y-4">
          <input type="hidden" name="id" value={area.id} />

          <div className="grid grid-cols-1 gap-4">
            <FormField
              error={getFieldError(updateResult?.validationErrors, "name")}
            >
              <div className="space-y-2">
                <Label htmlFor="edit-name">
                  Name <span className="text-destructive text-sm">*</span>
                </Label>
                <Input
                  id="edit-name"
                  name="name"
                  defaultValue={area.name}
                  required
                  aria-invalid={
                    !!getFieldError(updateResult?.validationErrors, "name")
                  }
                />
              </div>
            </FormField>

            <FormField
              error={getFieldError(
                updateResult?.validationErrors,
                "firehoseChannel",
              )}
            >
              <div className="space-y-2">
                <Label
                  htmlFor="edit-firehoseChannel"
                  className="flex items-center gap-2"
                >
                  <SlackIcon className="size-4" />
                  Slack Firehose Channel
                </Label>
                <Input
                  id="edit-firehoseChannel"
                  name="firehoseChannel"
                  defaultValue={area.firehoseChannel || ""}
                  placeholder="#firehose-*"
                />
              </div>
            </FormField>

            <FormField
              error={getFieldError(
                updateResult?.validationErrors,
                "description",
              )}
            >
              <div className="space-y-2">
                <Label htmlFor="edit-description">
                  Description{" "}
                  <span className="text-destructive text-sm">*</span>
                </Label>
                <Textarea
                  id="edit-description"
                  name="description"
                  defaultValue={area.description}
                  required
                  rows={3}
                  aria-invalid={
                    !!getFieldError(
                      updateResult?.validationErrors,
                      "description",
                    )
                  }
                />
              </div>
            </FormField>
          </div>

          <div className="flex items-center justify-end gap-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={updatePending}>
              {updatePending ? "Updating..." : "Update"}
            </Button>
          </div>

          {updateResult?.serverError && (
            <p className="text-destructive text-sm">
              {updateResult.serverError}
            </p>
          )}
        </form>
      </DialogContent>
    </Dialog>
  );
}
