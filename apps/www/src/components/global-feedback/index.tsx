"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";

import { Modal } from "@/components/ui/modal";
import { useFeedbackDraft } from "@/hooks/use-feedback-draft";
import { useRequestDraft } from "@/hooks/use-request-draft";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import {
  createNewCustomerFeedback,
  updateFeedback,
} from "@/lib/actions/feedback";
import { createNewRequest, updateRequest } from "@/lib/actions/requests";
import type { ActionError } from "@/lib/errors";
import { getErrorMessage } from "@/lib/errors";

import NewFeedbackForm from "./new-feedback/new-feedback-form";
import NewRequestForm from "./new-request/new-request-form";

const titleMap = {
  request: "Add New Feature Request",
  feedback: "Add Feedback",
  "edit-feedback": "Edit Feedback",
  "edit-request": "Edit Feature Request",
};

export default function GlobalFeedbackModal() {
  const {
    followRequest,
    modalState,
    setModalState,
    formState,
    setFormState,
    setAccountId,
    setRequestId,
    feedbackId,
    setFeedbackId,
    requestId,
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
    hasUnsavedChanges: hasUnsavedRequestChanges,
    clearDraft: clearRequestDraft,
  } = useRequestDraft();

  const resetStates = () => {
    setFormState("none"); // Set to default to clear from URL
    setAccountId(null);
    setRequestId(null);
    setFeedbackId(null);
    setOpportunityId(null);
    setClearErrors(true);
    setTimeout(() => setClearErrors(false), 100);
  };

  useEffect(() => {
    const handleCommandN = (event: KeyboardEvent) => {
      if (event.metaKey && event.key.toLowerCase() === "n") {
        event.preventDefault();
        void setModalState("open");
        void setFormState("feedback");
      }
    };

    window.addEventListener("keydown", handleCommandN);

    return () => {
      window.removeEventListener("keydown", handleCommandN);
    };
  }, [setModalState, setFormState]);

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      if (isClosingAfterSuccessRef.current) {
        isClosingAfterSuccessRef.current = false;
        void setModalState("closed");
        setTimeout(resetStates, 300);
        return;
      }

      const hasUnsavedChanges =
        (formState === "request" && hasUnsavedRequestChanges()) ||
        (formState === "feedback" && hasUnsavedFeedbackChanges());

      if (hasUnsavedChanges) {
        const confirmed = window.confirm(
          "You have unsaved changes. Are you sure you want to close without saving? Your draft will be lost.",
        );
        if (!confirmed) {
          return;
        }
        if (formState === "request") {
          clearRequestDraft();
        } else if (formState === "feedback") {
          clearFeedbackDraft();
        }
      }
      void setModalState("closed");
      setTimeout(resetStates, 300);
    } else {
      void setModalState("open");
      isClosingAfterSuccessRef.current = false;
    }
  };

  const handleSuccess = (data: unknown) => {
    if (formState === "request") {
      clearRequestDraft();
    } else if (formState === "feedback") {
      clearFeedbackDraft();
    }

    isClosingAfterSuccessRef.current = true;

    // Invalidate SWR cache for editing operations
    if (formState === "edit-feedback" && feedbackId) {
      const cacheKey = `/api/feedback/${encodeURIComponent(feedbackId)}`;
      mutate(cacheKey);
    }
    if (formState === "edit-request" && requestId) {
      const cacheKey = `/api/requests/${encodeURIComponent(requestId)}`;
      mutate(cacheKey);
    }

    // Show appropriate success message
    let message: string;

    if (formState === "feedback") {
      // Check if workflow was started (no requestId provided)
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
        "edit-feedback": "Feedback updated successfully",
        request: "Feature request created successfully",
        "edit-request": "Feature request updated successfully",
      };
      message = messages[formState] || "Operation completed successfully";
    }
    toast.success(message);

    // Navigate to the feature request page after success
    // This naturally clears the modal URL params
    let requestSlug: string | null = null;

    // For new feature requests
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
      requestSlug = (data.data.data as { slug: string }).slug;
    }

    // For new entries that matched to an existing feature request
    if (
      formState === "feedback" &&
      data &&
      typeof data === "object" &&
      "data" in data &&
      data.data &&
      typeof data.data === "object" &&
      "requestSlug" in data.data &&
      data.data.requestSlug
    ) {
      requestSlug = data.data.requestSlug as string;
    }

    if (requestSlug) {
      router.push(`/requests/${requestSlug}?sort=created-desc`);
      return;
    }

    // For other cases (workflow started, edit operations), reset states to close modal
    resetStates();
  };

  const handleError = (error: ActionError) => {
    const errorMessages = {
      feedback: "creating this feedback",
      "edit-feedback": "updating this feedback",
      request: "creating this feature request",
      "edit-request": "updating this feature request",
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
      formState === "feedback"
        ? createNewCustomerFeedback
        : formState === "edit-feedback"
          ? updateFeedback
          : formState === "request"
            ? createNewRequest
            : formState === "edit-request"
              ? updateRequest
              : createNewRequest,
    submitButton:
      formState === "edit-feedback" || formState === "edit-request"
        ? "Update"
        : "Add",
    loadingButtonText:
      formState === "edit-feedback" || formState === "edit-request"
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
