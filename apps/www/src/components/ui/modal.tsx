"use client";

import { VisuallyHidden } from "@radix-ui/react-visually-hidden";
import { Loader2 } from "lucide-react";
import type { SafeActionFn } from "next-safe-action";
import { useAction } from "next-safe-action/hooks";
import * as React from "react";
import type { ZodType } from "zod/v4";

import { useIsMobile } from "@/hooks/use-mobile";
import type { ActionError, FlattenedValidationErrors } from "@/lib/errors";
import { cn } from "@/lib/utils";

import { Button } from "./button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "./dialog";
import { Drawer, DrawerContent, DrawerHeader, DrawerTrigger } from "./drawer";

interface BaseModalProps {
  title?: string;
  description?: string;
  showCloseIcon?: boolean;
  trigger: React.ReactNode;
  contentClassName?: string;
  showMobileHandle?: boolean;
  showFooterDivider?: boolean;
  showCancelButton?: boolean;
  centerTitle?: boolean;
  headerAccessory?: React.ReactNode;
  footerAccessory?: React.ReactNode;
  children:
    | React.ReactNode
    | ((validationErrors?: FlattenedValidationErrors) => React.ReactNode);
  closeOnSuccess?: boolean;
  onSuccess?: (data: unknown) => void;
  onError?: (error: ActionError) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  dismissible?: boolean;
  clearErrors?: boolean;
}

interface ModalWithFormProps<
  TInput extends ZodType | undefined,
  TOutput extends readonly ZodType[],
> extends BaseModalProps {
  action: SafeActionFn<string, TInput, TOutput, unknown, unknown>;
  footerContent?: never;
  loadingButtonText?: string;
  submitButton: React.ReactNode;
  isSubmitButtonDestructive?: boolean;
  disableSubmit?: boolean;
}

interface ModalWithCustomFooterProps extends BaseModalProps {
  action?: never;
  submitButton?: never;
  loadingButtonText?: never;
  footerContent: React.ReactNode;
  isSubmitButtonDestructive?: never;
  disableSubmit?: never;
}

interface ModalWithoutFooterProps extends BaseModalProps {
  action?: never;
  submitButton?: never;
  footerContent?: never;
  loadingButtonText?: never;
  isSubmitButtonDestructive?: never;
  disableSubmit?: never;
}

type ModalProps<
  TInput extends ZodType | undefined = never,
  TOutput extends readonly ZodType[] = never,
> =
  | ModalWithFormProps<TInput, TOutput>
  | ModalWithCustomFooterProps
  | ModalWithoutFooterProps;

export function Modal({
  title,
  description,
  contentClassName,
  trigger,
  children,
  headerAccessory,
  loadingButtonText,
  showCloseIcon = true,
  showMobileHandle = true,
  showFooterDivider = true,
  centerTitle = true,
  footerAccessory,
  footerContent,
  showCancelButton = true,
  submitButton,
  isSubmitButtonDestructive = false,
  disableSubmit = false,
  action,
  closeOnSuccess = true,
  onSuccess,
  onError,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  dismissible = true,
  clearErrors = false,
}: ModalProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(false);
  const [validationErrors, setValidationErrors] = React.useState<
    FlattenedValidationErrors | undefined
  >();
  const isMobile = useIsMobile();
  const formRef = React.useRef<HTMLFormElement>(null);
  const [, startTransition] = React.useTransition();

  const isOpen = controlledOpen ?? uncontrolledOpen;
  const setIsOpen = controlledOnOpenChange ?? setUncontrolledOpen;

  // Clear validation errors when modal closes or when clearErrors prop is true
  React.useEffect(() => {
    if (!isOpen || clearErrors) {
      setValidationErrors(undefined);
    }
  }, [isOpen, clearErrors]);

  const { execute, isPending } = useAction(
    action as SafeActionFn<
      string,
      ZodType | undefined,
      readonly ZodType[],
      unknown,
      unknown
    >,
    {
      onSuccess: (data) => {
        // Clear validation errors on success
        setValidationErrors(undefined);
        // Call onSuccess callback BEFORE closing modal
        // This allows parent components to set flags/clear state before onOpenChange is called
        onSuccess?.(data);
        if (closeOnSuccess) {
          setIsOpen(false);
        }
      },
      onError: (error) => {
        // Store validation errors for field-level display
        setValidationErrors(
          error.error.validationErrors as FlattenedValidationErrors | undefined,
        );
        onError?.(error as ActionError);
      },
    },
  );

  // Custom form submission handler to prevent form reset on validation errors
  const handleFormSubmit = React.useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const formData = new FormData(event.currentTarget);
      execute(formData);
    },
    [execute],
  );

  const memoizedTrigger = React.useMemo(() => trigger, [trigger]);

  const footerButtons = (
    <>
      {footerAccessory}
      {showCancelButton && (
        <DialogClose asChild>
          <Button variant="outline" size="sm">
            Cancel
          </Button>
        </DialogClose>
      )}
      {footerContent}
      {submitButton && (
        <Button
          size="sm"
          variant={isSubmitButtonDestructive ? "destructive" : undefined}
          onClick={() => {
            startTransition(() => {
              if (formRef.current) {
                // Use the custom submit handler instead of requestSubmit
                const formData = new FormData(formRef.current);
                execute(formData);
              }
            });
          }}
          disabled={isPending || disableSubmit}
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isPending ? loadingButtonText : submitButton}
        </Button>
      )}
    </>
  );

  const shouldShowFooter = footerContent || submitButton || showCancelButton;

  const content = (
    <>
      {!title && !description ? (
        <VisuallyHidden>
          <DialogTitle>Modal Title</DialogTitle>
          <DialogDescription>Modal Description</DialogDescription>
        </VisuallyHidden>
      ) : (
        <DrawerHeader className="border-b border-b-surface-hover text-left">
          <div className="flex items-center justify-between gap-3">
            {title ? (
              <DialogTitle
                className={cn(
                  "flex-1",
                  centerTitle ? "text-center" : "text-left",
                )}
              >
                {title}
              </DialogTitle>
            ) : (
              <VisuallyHidden>
                <DialogTitle>{title}</DialogTitle>
              </VisuallyHidden>
            )}
            {headerAccessory && (
              <div className="flex items-center text-foreground/80 text-sm">
                {headerAccessory}
              </div>
            )}
          </div>
          {description ? (
            <DialogDescription>{description}</DialogDescription>
          ) : (
            <VisuallyHidden>
              <DialogDescription>{description}</DialogDescription>
            </VisuallyHidden>
          )}
        </DrawerHeader>
      )}
      <div className="flex-1 overflow-y-auto">
        {action ? (
          <form ref={formRef} onSubmit={handleFormSubmit}>
            {typeof children === "function"
              ? children(validationErrors)
              : children}
          </form>
        ) : typeof children === "function" ? (
          children(validationErrors)
        ) : (
          children
        )}
      </div>
      {shouldShowFooter && (
        <DialogFooter
          className={cn(
            "sticky bottom-0 gap-2 rounded-b-lg bg-background p-4",
            showFooterDivider && "border-t border-t-surface-hover",
          )}
        >
          {footerButtons}
        </DialogFooter>
      )}
    </>
  );

  if (!isMobile) {
    return (
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        {memoizedTrigger && (
          <DialogTrigger asChild>{memoizedTrigger}</DialogTrigger>
        )}
        <DialogContent
          showCloseButton={showCloseIcon}
          className={cn(
            "flex max-h-[85vh] flex-col overflow-hidden sm:max-w-lg",
            contentClassName,
          )}
        >
          {content}
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen} dismissible={dismissible}>
      {memoizedTrigger && (
        <DrawerTrigger asChild>{memoizedTrigger}</DrawerTrigger>
      )}
      <DrawerContent
        className={cn(
          "flex max-h-[85dvh] flex-col overflow-hidden",
          contentClassName,
        )}
        showMobileHandle={showMobileHandle}
      >
        {content}
      </DrawerContent>
    </Drawer>
  );
}
