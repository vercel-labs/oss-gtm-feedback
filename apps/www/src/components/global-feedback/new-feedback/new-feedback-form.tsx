"use client";

import { useEffect, useId, useRef } from "react";

import RelevantLinksTextarea from "@/components/global-feedback/new-entry/relevant-links-textarea";
import { FormField } from "@/components/ui/field-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useFeedback } from "@/hooks/use-feedback";
import { useFeedbackDraft } from "@/hooks/use-feedback-draft";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { FlattenedValidationErrors } from "@/lib/errors";
import { getFieldError } from "@/lib/errors";
import { cn } from "@/lib/utils";

import ProductAreaSelect from "./product-area-select";

export default function NewFeedbackForm({
  validationErrors,
}: {
  validationErrors?: FlattenedValidationErrors;
}) {
  const id = useId();
  const { formState, feedbackId } = useSharedQueryStates();
  const isEditing = formState === "edit-feedback";
  const { draft, saveDraft, clearDraft } = useFeedbackDraft();
  const areaIdsRef = useRef<string[]>([]);
  const relatedLinksRef = useRef<string[]>([]);

  // Fetch feedback data if editing
  const { feedback, loading } = useFeedback(isEditing ? feedbackId : null);

  // Initialize refs with draft values when draft is available
  useEffect(() => {
    if (!isEditing && draft) {
      areaIdsRef.current = draft.areaIds || [];
      relatedLinksRef.current = draft.relatedLinks || [];
    }
  }, [isEditing, draft]);

  // Clear draft when editing (we don't want to restore drafts for edits)
  useEffect(() => {
    if (isEditing) {
      clearDraft();
    }
  }, [isEditing, clearDraft]);

  // Save draft on form changes (only for new feedback, not editing)
  const handleFormChange = (
    updates: Partial<{
      title?: string;
      description?: string;
      linearUrl?: string;
      areaIds?: string[];
      relatedLinks?: string[];
    }>,
  ) => {
    if (isEditing) return;

    // Get current values from updates or draft
    const title = updates.title ?? draft?.title ?? "";
    const description = updates.description ?? draft?.description ?? "";
    const linearUrl = updates.linearUrl ?? draft?.linearUrl ?? "";
    const areaIds =
      updates.areaIds ?? areaIdsRef.current ?? draft?.areaIds ?? [];
    const relatedLinks =
      updates.relatedLinks ??
      relatedLinksRef.current ??
      draft?.relatedLinks ??
      [];

    saveDraft({
      title,
      description,
      linearUrl,
      areaIds,
      relatedLinks,
    });
  };

  const handleAreaIdsChange = (areaIds: string[]) => {
    areaIdsRef.current = areaIds;
    handleFormChange({ areaIds });
  };

  const handleRelatedLinksChange = (links: string[]) => {
    relatedLinksRef.current = links;
    handleFormChange({ relatedLinks: links });
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFormChange({ title: e.target.value });
  };

  const handleDescriptionChange = (
    e: React.ChangeEvent<HTMLTextAreaElement>,
  ) => {
    handleFormChange({ description: e.target.value });
  };

  const handleLinearUrlChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFormChange({ linearUrl: e.target.value });
  };

  if (isEditing && loading) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
      </div>
    );
  }

  // Determine default values: editing > draft > empty
  const defaultTitle = isEditing ? feedback?.title || "" : draft?.title || "";
  const defaultDescription = isEditing
    ? feedback?.description || ""
    : draft?.description || "";
  const defaultAreaIds = isEditing
    ? feedback?.areaIds || []
    : draft?.areaIds || [];
  const defaultRelatedLinks = isEditing
    ? feedback?.relatedLinks || []
    : draft?.relatedLinks || [];
  const defaultLinearUrl = isEditing
    ? feedback?.linearUrl || ""
    : draft?.linearUrl || "";

  return (
    <div className="space-y-3">
      {isEditing && (
        <input type="hidden" name="feedbackId" value={feedbackId} />
      )}
      <FormField error={getFieldError(validationErrors, "title")}>
        <div className="space-y-2">
          <Label htmlFor={id} className="gap-1">
            Title <span className="text-destructive text-sm">*</span>
          </Label>
          <Input
            id={id}
            required
            name="title"
            placeholder="What's your feature request?"
            defaultValue={defaultTitle}
            onChange={handleTitleChange}
            className={cn(
              getFieldError(validationErrors, "title") && "border-destructive",
              "min-h-11",
            )}
          />
        </div>
      </FormField>
      <ProductAreaSelect
        error={getFieldError(validationErrors, "areaIds")}
        defaultValue={defaultAreaIds}
        onChange={handleAreaIdsChange}
      />
      <FormField error={getFieldError(validationErrors, "description")}>
        <div>
          <Label htmlFor={id} className="gap-1">
            Description <span className="text-destructive text-sm">*</span>
          </Label>
          <Textarea
            id={id}
            required
            name="description"
            className={cn(
              "mt-2 mb-1",
              getFieldError(validationErrors, "description") &&
                "border-destructive",
            )}
            placeholder="Leave a message"
            defaultValue={defaultDescription}
            onChange={handleDescriptionChange}
          />
          <p className="text-muted-foreground text-xs">
            Focus on the problem and the pain rather than prescribing a specific
            solution.
          </p>
        </div>
      </FormField>
      <FormField error={getFieldError(validationErrors, "relatedLinks")}>
        <RelevantLinksTextarea
          name="relatedLinks"
          defaultLinks={defaultRelatedLinks}
          description="Add any relevant links that provide additional context (e.g., Slack, Notion, Gong, Linear, etc.)."
          placeholder="Paste or type a link, then press Enter"
          onChange={handleRelatedLinksChange}
        />
      </FormField>
      <FormField error={getFieldError(validationErrors, "linearUrl")}>
        <div className="space-y-2">
          <Label htmlFor={`${id}-linear`} className="gap-1">
            Linear URL
          </Label>
          <Input
            id={`${id}-linear`}
            name="linearUrl"
            type="url"
            pattern="https://linear\.app/.*"
            placeholder="https://linear.app/team/issue/..."
            defaultValue={defaultLinearUrl}
            onChange={handleLinearUrlChange}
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
  );
}
