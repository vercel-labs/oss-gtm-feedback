"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { Modal } from "@/components/ui/modal";
import { useRequestDraft } from "@/hooks/use-request-draft";
import { useFeedbackDraft } from "@/hooks/use-feedback-draft";
import useSharedQueryStates, {
  type FormState,
} from "@/hooks/use-shared-query-states";
import { createNewRequest, updateRequest } from "@/lib/actions/requests";
import {
  createNewCustomerFeedback,
  updateFeedback,
} from "@/lib/actions/feedback";
import type { ActionError } from "@/lib/errors";
import { getErrorMessage } from "@/lib/errors";
import NewRequestForm from "./new-request/new-request-form";
import NewFeedbackForm from "./new-feedback/new-feedback-form";
import { ArrowLeft } from "lucide-react";

const titleMap: Record<FormState, string> = {
  request: "Add New Feature Request",
  feedback: "Add Feedback",
  "edit-feedback": "Edit Feedback",
  "edit-request": "Edit Feature Request",
};

const actionMap: Record<FormState, any> = {
  request: createNewRequest,
  feedback: createNewCustomerFeedback,
  "edit-feedback": updateFeedback,
  "edit-request": updateRequest,
};

const submitButtonMap: Record<FormState, string> = {
  request: "Add",
  feedback: "Add",
  "edit-feedback": "Update",
  "edit-request": "Update",
};

const loadingButtonTextMap: Record<FormState, string> = {
  request: "Adding...",
  feedback: "Adding...",
  "edit-feedback": "Updating...",
  "edit-request": "Updating...",
};

const successMessageMap: Record<FormState, string> = {
  request: "Feature request created successfully",
  feedback: "Feedback created successfully",
  "edit-feedback": "Feedback updated successfully",
  "edit-request": "Feature request updated successfully",
};

const errorContextMap: Record<FormState, string> = {
  request: "creating this feature request",
  feedback: "creating this feedback",
  "edit-feedback": "updating this feedback",
  "edit-request": "updating this feature request",
};

// Helper to extract feedback slug from action response
function getSlugFromResponse(
  data: unknown,
  formState: FormState,
): string | null {
  if (formState === "request") {
    // Response structure: { data: { data: { slug } } }
    if (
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
      return (data.data.data as { slug: string }).slug;
    }
  }

  if (formState === "feedback") {
    // Response structure: { data: { feedbackSlug } }
    if (
      data &&
      typeof data === "object" &&
      "data" in data &&
      data.data &&
      typeof data.data === "object" &&
      "feedbackSlug" in data.data &&
      data.data.feedbackSlug
    ) {
      return data.data.feedbackSlug as string;
    }
  }

  return null;
}

// Helper to check if workflow was started (entry without immediate match)
function wasWorkflowStarted(data: unknown): boolean {
  if (
    data &&
    typeof data === "object" &&
    "data" in data &&
    data.data &&
    typeof data.data === "object" &&
    "workflowStarted" in data.data &&
    data.data.workflowStarted === true
  ) {
    return true;
  }
  if (
    data &&
    typeof data === "object" &&
    "workflowStarted" in data &&
    (data as { workflowStarted: boolean }).workflowStarted === true
  ) {
    return true;
  }
  return false;
}

export default function GlobalFeedbackModal() {
  const {
    followRequest,
    modalState,
    formState,
    feedbackId,
    requestId,
    setStates,
    clearAllStates,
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
    hasUnsavedChanges: hasUnsavedRequestChanges,
    clearDraft: clearRequestDraft,
  } = useRequestDraft();

  const resetStates = () => {
    clearAllStates();
    setClearErrors(true);
    setTimeout(() => setClearErrors(false), 100);
  };

  useEffect(() => {
    const handleCommandN = (event: KeyboardEvent) => {
      if (event.metaKey && event.key.toLowerCase() === "n") {
        event.preventDefault();
        // Open modal with feedback form using batch update
        void setStates({ modalState: "open", formState: "feedback" });
      }
    };

    window.addEventListener("keydown", handleCommandN);

    return () => {
      window.removeEventListener("keydown", handleCommandN);
    };
  }, [setStates]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      // Don't show confirmation if we're closing after a successful submission
      if (isClosingAfterSuccessRef.current) {
        isClosingAfterSuccessRef.current = false;
        resetStates();
        return;
      }

      // Check if we have unsaved changes
      const hasUnsavedChanges =
        (formState === "request" && hasUnsavedRequestChanges()) ||
        (formState === "feedback" && hasUnsavedFeedbackChanges());

      if (hasUnsavedChanges) {
        const confirmed = window.confirm(
          "You have unsaved changes. Are you sure you want to close without saving? Your draft will be lost.",
        );
        if (!confirmed) {
          // User cancelled, keep modal open
          return;
        }
        // User confirmed, clear draft and close
        if (formState === "request") {
          clearRequestDraft();
        } else if (formState === "feedback") {
          clearFeedbackDraft();
        }
      }
      // Proceed with closing
      resetStates();
    } else {
      void setStates({ modalState: "open" });
      // Reset the flag when opening the modal
      isClosingAfterSuccessRef.current = false;
    }
  };

  const handleSuccess = (data: unknown) => {
    // Clear draft first to ensure hasUnsavedChanges() returns false
    if (formState === "request") clearRequestDraft();
    if (formState === "feedback") clearFeedbackDraft();

    // Mark closing after success to skip confirmation dialog
    isClosingAfterSuccessRef.current = true;

    // Invalidate SWR cache for editing operations
    if (formState === "edit-feedback" && feedbackId) {
      mutate(`/api/feedback/${encodeURIComponent(feedbackId)}`);
    }
    if (formState === "edit-request" && requestId) {
      mutate(`/api/requests/${encodeURIComponent(requestId)}`);
    }

    // Show success message
    const message =
      formState === "feedback" && wasWorkflowStarted(data)
        ? "Thanks for adding feedback!"
        : successMessageMap[formState];
    toast.success(message);

    // For NEW creations, navigate to the feature request page
    const feedbackSlug = getSlugFromResponse(data, formState);
    if (feedbackSlug && (formState === "request" || formState === "feedback")) {
      router.push(`/requests/${feedbackSlug}?sort=created-desc`);
      return;
    }

    // For edits and workflow-started cases, just close the modal
    resetStates();
  };

  const handleError = (error: ActionError) => {
    const context = errorContextMap[formState] || "performing this action";
    toast.error(getErrorMessage(error, `There was an issue ${context}`));
  };

  const headerAccessory =
    formState === "request" ? (
      <button
        type="button"
        onClick={() => setStates({ formState: "feedback" })}
        className="cursor-pointer absolute top-4 left-4 flex items-center gap-1.5 rounded-lg py-1 pr-2 pl-0 text-muted-foreground transition-all hover:bg-neutral-50 hover:pl-2"
      >
        <ArrowLeft className="size-4" />
        <span className="font-medium text-xs">Back</span>
      </button>
    ) : null;

  const formProps = {
    action: actionMap[formState],
    submitButton: submitButtonMap[formState],
    loadingButtonText: loadingButtonTextMap[formState],
    showCancelButton: true,
  };

  return (
    <Modal
      centerTitle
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
      closeOnSuccess={false}
      {...formProps}
    >
      {(validationErrors) => (
        <div className="max-h-[80vh] overflow-y-auto p-4 py-2">
          <input type="hidden" name="followRequest" value={followRequest} />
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
              {(formState === "feedback" || formState === "edit-feedback") && (
                <NewFeedbackForm validationErrors={validationErrors} />
              )}
              {(formState === "request" || formState === "edit-request") && (
                <NewRequestForm validationErrors={validationErrors} />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </Modal>
  );
}
