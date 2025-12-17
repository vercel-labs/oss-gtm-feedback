"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { Modal } from "@/components/ui/modal";
import { useEntryDraft } from "@/hooks/use-entry-draft";
import { useFeedbackDraft } from "@/hooks/use-feedback-draft";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { createNewCustomerEntry, updateEntry } from "@/lib/actions/entries";
import { createNewFeedbackItem, updateFeedback } from "@/lib/actions/feedback";
import type { ActionError } from "@/lib/errors";
import { getErrorMessage } from "@/lib/errors";

import NewEntryForm from "./new-entry/new-entry-form";
import NewFeedbackForm from "./new-feedback/new-feedback-form";

const titleMap = {
  feedback: "Add New Feature Request",
  entry: "Add Feedback",
  "edit-entry": "Edit Feedback",
  "edit-feedback": "Edit Feature Request",
};

export default function GlobalFeedbackModal() {
  const {
    followEntry,
    modalState,
    setModalState,
    formState,
    setFormState,
    setAccountId,
    setFeedbackId,
    entryId,
    setEntryId,
    feedbackId,
    setOpportunityId,
  } = useSharedQueryStates();

  const [clearErrors, setClearErrors] = useState(false);
  const isClosingAfterSuccessRef = useRef(false);
  const { mutate } = useSWRConfig();
  const router = useRouter();
  const {
    hasUnsavedChanges: hasUnsavedFeedbackChanges,
    clearDraft: clearFeedbackDraft,
  } = useFeedbackDraft();
  const {
    hasUnsavedChanges: hasUnsavedEntryChanges,
    clearDraft: clearEntryDraft,
  } = useEntryDraft();

  const resetStates = () => {
    setFormState("none"); // Set to default to clear from URL
    setAccountId(null);
    setFeedbackId(null);
    setEntryId(null);
    setOpportunityId(null);
    // Clear validation errors when going back
    setClearErrors(true);
    // Reset the clear flag after a brief moment
    setTimeout(() => setClearErrors(false), 100);
  };

  useEffect(() => {
    const handleCommandN = (event: KeyboardEvent) => {
      if (event.metaKey && event.key.toLowerCase() === "n") {
        event.preventDefault();
        void setModalState("open");
        void setFormState("entry");
      }
    };

    window.addEventListener("keydown", handleCommandN);

    return () => {
      window.removeEventListener("keydown", handleCommandN);
    };
  }, [setModalState, setFormState]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      // Don't show confirmation if we're closing after a successful submission
      if (isClosingAfterSuccessRef.current) {
        isClosingAfterSuccessRef.current = false;
        void setModalState("closed");
        setTimeout(resetStates, 300);
        return;
      }

      // Check if we have unsaved changes
      const hasUnsavedChanges =
        (formState === "feedback" && hasUnsavedFeedbackChanges()) ||
        (formState === "entry" && hasUnsavedEntryChanges());

      if (hasUnsavedChanges) {
        const confirmed = window.confirm(
          "You have unsaved changes. Are you sure you want to close without saving? Your draft will be lost.",
        );
        if (!confirmed) {
          // User cancelled, keep modal open
          return;
        }
        // User confirmed, clear draft and close
        if (formState === "feedback") {
          clearFeedbackDraft();
        } else if (formState === "entry") {
          clearEntryDraft();
        }
      }
      // Proceed with closing
      void setModalState("closed");
      setTimeout(resetStates, 300);
    } else {
      void setModalState("open");
      // Reset the flag when opening the modal
      isClosingAfterSuccessRef.current = false;
    }
  };

  const handleSuccess = (data: unknown) => {
    // IMPORTANT: Clear draft FIRST, before anything else
    // This ensures hasUnsavedChanges() returns false immediately
    if (formState === "feedback") {
      clearFeedbackDraft();
    } else if (formState === "entry") {
      clearEntryDraft();
    }

    // Mark that we're closing after success to skip confirmation dialog
    // Use ref so it persists and is checked in handleOpenChange
    isClosingAfterSuccessRef.current = true;

    // Invalidate SWR cache for editing operations
    if (formState === "edit-entry" && entryId) {
      const cacheKey = `/api/entries/${encodeURIComponent(entryId)}`;
      mutate(cacheKey);
    }
    if (formState === "edit-feedback" && feedbackId) {
      const cacheKey = `/api/feedback/${encodeURIComponent(feedbackId)}`;
      mutate(cacheKey);
    }

    // Show appropriate success message
    let message: string;

    if (formState === "entry") {
      // Check if workflow was started (no feedbackId provided)
      const workflowStarted =
        (data &&
          typeof data === "object" &&
          "data" in data &&
          data.data &&
          typeof data.data === "object" &&
          "workflowStarted" in data.data &&
          data.data.workflowStarted === true) ||
        (data &&
          typeof data === "object" &&
          "workflowStarted" in data &&
          data.workflowStarted === true);

      message = workflowStarted
        ? "Thanks for adding feedback!"
        : "Feedback created successfully";
    } else {
      const messages: Record<string, string> = {
        "edit-entry": "Feedback updated successfully",
        feedback: "Feature request created successfully",
        "edit-feedback": "Feature request updated successfully",
      };
      message = messages[formState] || "Operation completed successfully";
    }
    if (message) {
      toast.success(message, {
        action:
          formState === "entry"
            ? undefined
            : {
                label: "View",
                onClick: () => {
                  if (
                    formState === "feedback" &&
                    data &&
                    typeof data === "object" &&
                    "data" in data &&
                    data.data &&
                    typeof data.data === "object" &&
                    "data" in data.data &&
                    data.data.data &&
                    typeof data.data.data === "object" &&
                    "slug" in data.data.data
                  ) {
                    const resultData = data.data.data as {
                      id: string;
                      slug: string;
                    };
                    router.push(`/requests/${resultData.slug}`);
                  }
                },
              },
      });
    }

    resetStates();
  };

  const handleError = (error: ActionError) => {
    const errorMessages = {
      entry: "creating this feedback",
      "edit-entry": "updating this feedback",
      feedback: "creating this feature request",
      "edit-feedback": "updating this feature request",
    };

    const actionType =
      errorMessages[formState as keyof typeof errorMessages] ||
      "performing this action";
    const errorMessage = getErrorMessage(
      error,
      `There was an issue ${actionType}`,
    );
    toast.error(errorMessage);
  };

  const headerAccessory = null;

  const formProps = {
    action:
      formState === "entry"
        ? createNewCustomerEntry
        : formState === "edit-entry"
          ? updateEntry
          : formState === "feedback"
            ? createNewFeedbackItem
            : formState === "edit-feedback"
              ? updateFeedback
              : createNewFeedbackItem,
    submitButton:
      formState === "edit-entry" || formState === "edit-feedback"
        ? "Update"
        : "Add",
    loadingButtonText:
      formState === "edit-entry" || formState === "edit-feedback"
        ? "Updating..."
        : "Adding...",
    showCancelButton: true,
  };

  return (
    <Modal
      centerTitle={false}
      showCloseIcon={false}
      title={
        titleMap[formState as keyof typeof titleMap] ||
        "Add New Feature Request"
      }
      open={modalState === "open"}
      headerAccessory={headerAccessory}
      trigger={null}
      onOpenChange={handleOpenChange}
      onSuccess={handleSuccess}
      onError={handleError}
      clearErrors={clearErrors}
      {...formProps}
    >
      {(validationErrors) => (
        <div className="max-h-[80vh] overflow-y-auto p-4">
          <input type="hidden" name="followEntry" value={followEntry} />
          <AnimatePresence mode="popLayout">
            <motion.div
              key={formState}
              initial={{ opacity: 0, y: 10 }}
              animate={{
                opacity: 1,
                y: 0,
                transition: { duration: 0.3, ease: "easeOut" },
              }}
              exit={{
                opacity: 0,
                y: -10,
                transition: { duration: 0, ease: "linear" },
              }}
            >
              {(formState === "entry" || formState === "edit-entry") && (
                <NewEntryForm validationErrors={validationErrors} />
              )}
              {(formState === "feedback" || formState === "edit-feedback") && (
                <NewFeedbackForm validationErrors={validationErrors} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Modal>
  );
}
