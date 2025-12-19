"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const DRAFT_STORAGE_KEY = "request-draft";

export interface RequestDraft {
  title: string;
  description: string;
  linearUrl: string;
  areaIds: string[];
  relatedLinks: string[];
}

function getDraft(): RequestDraft | null {
  if (typeof window === "undefined") return null;
  try {
    const stored = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!stored) return null;
    return JSON.parse(stored) as RequestDraft;
  } catch {
    return null;
  }
}

function saveDraft(draft: RequestDraft | null): void {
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

function hasDraftContent(draft: RequestDraft): boolean {
  return !!(
    draft.title?.trim() ||
    draft.description?.trim() ||
    draft.linearUrl?.trim() ||
    draft.areaIds?.length ||
    draft.relatedLinks?.length
  );
}

export function useRequestDraft() {
  const [draft, setDraftState] = useState<RequestDraft | null>(() =>
    getDraft(),
  );
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Load draft on mount
  useEffect(() => {
    setDraftState(getDraft());
  }, []);

  // Save draft with debouncing
  const saveDraftDebounced = useCallback((newDraft: Partial<RequestDraft>) => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      const currentDraft = getDraft();
      const updatedDraft: RequestDraft = {
        title: newDraft.title ?? currentDraft?.title ?? "",
        description: newDraft.description ?? currentDraft?.description ?? "",
        linearUrl: newDraft.linearUrl ?? currentDraft?.linearUrl ?? "",
        areaIds: newDraft.areaIds ?? currentDraft?.areaIds ?? [],
        relatedLinks: newDraft.relatedLinks ?? currentDraft?.relatedLinks ?? [],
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
