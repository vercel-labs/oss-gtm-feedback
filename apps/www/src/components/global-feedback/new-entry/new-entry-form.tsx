"use client";

import { useEffect, useId } from "react";

import { SeverityDropdown } from "@/components/global-feedback/new-entry/severity-dropdown";
import { FormField } from "@/components/ui/field-error";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useEntry } from "@/hooks/use-entry";
import { useEntryDraft } from "@/hooks/use-entry-draft";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import type { Severity } from "@feedback/db/types";
import type { FlattenedValidationErrors } from "@/lib/errors";
import { getFieldError } from "@/lib/errors";
import { cn } from "@/lib/utils";

import { OpportunitiesDropdown } from "./opportunities-dropdown";
import RelevantLinksTextarea from "./relevant-links-textarea";
import SearchAccountsInput from "./search-accounts-input";
import SearchFeedbackInput from "./search-feedback-input";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Info } from "lucide-react";

export default function NewEntryForm({
  validationErrors,
}: {
  validationErrors?: FlattenedValidationErrors;
}) {
  const id = useId();

  const {
    accountId,
    entryId,
    setOpportunityId,
    formState,
    feedbackId,
    opportunityId,
  } = useSharedQueryStates();

  const isEditing = formState === "edit-entry";
  const { draft, saveDraft, clearDraft } = useEntryDraft();

  // For editing, fetch the entry data
  const { entry, account, loading } = useEntry(isEditing ? entryId : null);

  // Determine if we're in editing mode and have data
  const editingWithData = !!(isEditing && entry && !loading);
  const effectiveAccountId = editingWithData ? entry.accountId : accountId;

  // Set the opportunity ID in query state when editing so it gets highlighted
  useEffect(() => {
    if (editingWithData && entry.opportunityId && setOpportunityId) {
      setOpportunityId(entry.opportunityId);
    }
  }, [editingWithData, entry?.opportunityId, setOpportunityId]);

  // Clear draft when editing (we don't want to restore drafts for edits)
  useEffect(() => {
    if (isEditing) {
      clearDraft();
    }
  }, [isEditing, clearDraft]);

  // Save draft on form changes (only for new entries, not editing)
  const handleFormChange = (
    updates: Partial<{
      feedbackId?: string;
      severity?: Severity;
      accountId?: string;
      opportunityId?: string;
      description?: string;
      externalLinks?: string[];
    }>,
  ) => {
    if (isEditing) return;

    saveDraft({
      feedbackId: updates.feedbackId ?? feedbackId ?? draft?.feedbackId ?? "",
      severity: (updates.severity ?? draft?.severity ?? "low") as Severity,
      accountId: updates.accountId ?? accountId ?? draft?.accountId ?? "",
      opportunityId:
        updates.opportunityId ?? opportunityId ?? draft?.opportunityId ?? "",
      description: updates.description ?? draft?.description ?? "",
      externalLinks: updates.externalLinks ?? draft?.externalLinks ?? [],
    });
  };

  // Show loading state when editing and data is loading
  if (isEditing && loading) {
    return (
      <div className="space-y-4">
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
        <div className="flex gap-3">
          <div className="h-16 flex-1 animate-pulse rounded-xl bg-neutral-200" />
          <div className="h-16 w-48 animate-pulse rounded-xl bg-neutral-200" />
        </div>
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-24 animate-pulse rounded-xl bg-neutral-200" />
        <div className="h-16 animate-pulse rounded-xl bg-neutral-200" />
      </div>
    );
  }

  // Show error if editing but no entry found
  if (isEditing && !loading && !entry) {
    return (
      <div className="text-center text-muted-foreground">
        Entry not found or you don't have permission to edit it.
      </div>
    );
  }

  // Determine default values: editing > draft > empty
  const defaultFeedbackId = isEditing
    ? entry?.feedbackId
    : draft?.feedbackId || feedbackId || undefined;
  const defaultSeverity = isEditing
    ? entry?.severity
    : draft?.severity || undefined;
  const defaultDescription = isEditing
    ? entry?.description
    : draft?.description || undefined;
  const defaultExternalLinks = isEditing
    ? entry?.externalLinks
    : draft?.externalLinks || undefined;

  return (
    <div>
      {/* Hidden entry ID field for editing */}
      {editingWithData && (
        <input type="hidden" name="entryId" value={entry.id} />
      )}

      <FormField error={getFieldError(validationErrors, "feedbackId")}>
        <div className="space-y-2">
          <Label htmlFor={id} className="gap-1">
            Feature Request
            {!editingWithData && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Info size={16} className="text-muted-foreground" />
                </TooltipTrigger>
                <TooltipContent
                  align="start"
                  className="max-w-60 w-max text-balance text-center"
                >
                  Leave blank to automatically match with an existing feature
                  request
                </TooltipContent>
              </Tooltip>
            )}
          </Label>
          <SearchFeedbackInput
            error={getFieldError(validationErrors, "feedbackId")}
            disabled={editingWithData}
            defaultValue={
              editingWithData
                ? {
                    id: entry.feedbackId,
                    title: entry.feedback?.title || "Unknown Feature Request",
                    slug: entry.feedback?.slug || "",
                  }
                : defaultFeedbackId
                  ? { id: defaultFeedbackId, title: "", slug: "" }
                  : undefined
            }
            onChange={(feedbackId) => handleFormChange({ feedbackId })}
          />
        </div>
      </FormField>

      <div className="mt-4 flex w-full flex-col gap-3 sm:flex-row sm:items-start">
        <FormField
          className="order-1 flex-none sm:order-2"
          error={getFieldError(validationErrors, "severity")}
        >
          <div className="w-full space-y-2">
            <Label htmlFor={id} className="gap-1">
              Severity <span className="text-destructive text-sm">*</span>
            </Label>

            <SeverityDropdown
              disabled={editingWithData}
              defaultValue={defaultSeverity}
              error={getFieldError(validationErrors, "severity")}
              onChange={(severity) => handleFormChange({ severity })}
            />
          </div>
        </FormField>

        <FormField
          className="order-2 min-w-0 flex-1 sm:order-1"
          error={getFieldError(validationErrors, "accountId")}
        >
          <div className="w-full space-y-2">
            <Label htmlFor={id} className="gap-1">
              Account <span className="text-destructive text-sm">*</span>
            </Label>
            <SearchAccountsInput
              disabled={editingWithData}
              error={getFieldError(validationErrors, "accountId")}
              defaultValue={
                editingWithData && account
                  ? {
                      id: account.id,
                      name: account.name,
                      logo: account.logo,
                    }
                  : undefined
              }
              onChange={(accountId) => handleFormChange({ accountId })}
            />
          </div>
        </FormField>
      </div>

      <FormField
        className="mt-2 w-full space-y-2"
        error={getFieldError(validationErrors, "opportunityId")}
      >
        <Label htmlFor={id}>Opportunity</Label>
        <OpportunitiesDropdown
          accountId={effectiveAccountId}
          error={getFieldError(validationErrors, "opportunityId")}
          onChange={(opportunityId) => handleFormChange({ opportunityId })}
        />
      </FormField>

      <FormField
        error={getFieldError(validationErrors, "description")}
        className="mt-4"
      >
        <div className="mt-2">
          <Label htmlFor={id} className="mb-2 gap-1">
            Customer Pain <span className="text-destructive text-sm">*</span>
          </Label>
          <Textarea
            id={id}
            placeholder="Leave a message"
            required
            name="description"
            defaultValue={defaultDescription}
            onChange={(e) => handleFormChange({ description: e.target.value })}
            className={cn({
              "border-destructive": getFieldError(
                validationErrors,
                "description",
              ),
            })}
          />
          <p className="mt-1 text-muted-foreground text-xs">
            What customer pain does this solve, and what outcome does it enable?
          </p>
        </div>
      </FormField>
      <RelevantLinksTextarea
        className="pt-2"
        defaultLinks={defaultExternalLinks}
        onChange={(links) => handleFormChange({ externalLinks: links })}
      />
    </div>
  );
}
