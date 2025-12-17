"use client";

import { useAction } from "next-safe-action/hooks";

import { SlackIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { FormField } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createArea } from "@/lib/actions/areas";
import { getFieldError } from "@/lib/errors";

export function AreasForm() {
  const { execute, result, isPending } = useAction(createArea);

  return (
    <div className="rounded-lg border bg-card p-6">
      <div className="mb-4">
        <h2 className="font-semibold text-lg">Create New Area</h2>
        <p className="text-muted-foreground text-sm">
          Add a new product area for feedback categorization
        </p>
      </div>

      <form action={execute} className="space-y-4">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <FormField error={getFieldError(result?.validationErrors, "name")}>
            <div className="space-y-2">
              <Label htmlFor="name">
                Name <span className="text-destructive text-sm">*</span>
              </Label>
              <Input
                id="name"
                name="name"
                placeholder="Area Name"
                required
                aria-invalid={!!getFieldError(result?.validationErrors, "name")}
              />
            </div>
          </FormField>

          <FormField
            error={getFieldError(result?.validationErrors, "firehoseChannel")}
          >
            <div className="space-y-2">
              <Label
                htmlFor="firehoseChannel"
                className="flex items-center gap-2"
              >
                <SlackIcon className="size-4" />
                Firehose Channel ID
              </Label>
              <Input
                id="firehoseChannel"
                name="firehoseChannel"
                placeholder="C07A1B2C3D4"
              />
            </div>
          </FormField>
        </div>

        <FormField
          error={getFieldError(result?.validationErrors, "description")}
        >
          <div className="space-y-2">
            <Label htmlFor="description">
              Description <span className="text-destructive text-sm">*</span>
            </Label>
            <Textarea
              id="description"
              name="description"
              placeholder="Describe what this area covers..."
              required
              rows={3}
              aria-invalid={
                !!getFieldError(result?.validationErrors, "description")
              }
            />
          </div>
        </FormField>

        <div className="flex items-center gap-4">
          <Button type="submit" disabled={isPending}>
            {isPending ? "Creating..." : "Create Area"}
          </Button>

          {result?.serverError && (
            <p className="text-destructive text-sm">{result.serverError}</p>
          )}

          {result?.data?.success && (
            <p className="text-green-600 text-sm">Area created successfully!</p>
          )}
        </div>
      </form>
    </div>
  );
}
