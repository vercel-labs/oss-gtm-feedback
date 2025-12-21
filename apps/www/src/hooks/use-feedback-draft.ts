"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { Severity } from "@feedback/db/types";

const DRAFT_STORAGE_KEY = "feedback-draft";

export interface FeedbackDraft {
  requestId: string;
  severity: Severity;
  accountId: string;
  opportunityId: string;
  description: string;
  externalLinks: string[];
}

function getDraft(): FeedbackDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as FeedbackDraft;
  } catch {
    return null;
  }
}

function saveDraft(draft: FeedbackDraft | null): void {
  if (typeof window === "undefined") return;
  try {
    if (draft && hasDraftContent(draft)) {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    } else {
      localStorage.removeItem(DRAFT_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

function hasDraftContent(draft: FeedbackDraft): boolean {
  return !!(
    draft.requestId?.trim() ||
    draft.severity ||
    draft.accountId?.trim() ||
    draft.opportunityId?.trim() ||
    draft.description?.trim() ||
    draft.externalLinks?.length
  );
}

export function useFeedbackDraft() {
  const [draft, setDraftState] = useState<FeedbackDraft | null>(() =>
    getDraft(),
  );
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load draft on mount
  useEffect(() => {
    setDraftState(getDraft());
  }, []);

  // Save draft with debouncing
  const saveDraftDebounced = useCallback((newDraft: Partial<FeedbackDraft>) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const currentDraft = getDraft();
      const updatedDraft: FeedbackDraft = {
        requestId: newDraft.requestId ?? currentDraft?.requestId ?? "",
        severity: (newDraft.severity ??
          currentDraft?.severity ??
          "low") as Severity,
        accountId: newDraft.accountId ?? currentDraft?.accountId ?? "",
        opportunityId:
          newDraft.opportunityId ?? currentDraft?.opportunityId ?? "",
        description: newDraft.description ?? currentDraft?.description ?? "",
        externalLinks:
          newDraft.externalLinks ?? currentDraft?.externalLinks ?? [],
      };

      if (hasDraftContent(updatedDraft)) {
        saveDraft(updatedDraft);
        setDraftState(updatedDraft);
      } else {
        saveDraft(null);
        setDraftState(null);
      }
    }, 500); // Debounce for 500ms
  }, []);

  const clearDraft = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    saveDraft(null);
    setDraftState(null);
  }, []);

  const hasUnsavedChanges = useCallback(() => {
    const currentDraft = getDraft();
    return currentDraft !== null && hasDraftContent(currentDraft);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  return {
    draft,
    saveDraft: saveDraftDebounced,
    clearDraft,
    hasUnsavedChanges,
  };
}
