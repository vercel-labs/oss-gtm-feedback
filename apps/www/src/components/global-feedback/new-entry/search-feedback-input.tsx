"use client";

import { CheckIcon, ChevronDownIcon, Loader2Icon } from "lucide-react";
import { useEffect, useId, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useFeedback } from "@/hooks/use-feedback";
import { useFeedbackList } from "@/hooks/use-feedback-list";
import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { cn } from "@/lib/utils";

interface FeedbackValue {
  id: string;
  title: string;
  slug: string;
}

interface SearchFeedbackInputProps {
  disabled?: boolean;
  error?: string;
  defaultValue?: FeedbackValue;
  onChange?: (feedbackId: string) => void;
}

export default function SearchFeedbackInput({
  error,
  disabled = false,
  defaultValue,
  onChange,
}: SearchFeedbackInputProps = {}) {
  const id = useId();
  const { setFormState, feedbackId, setFeedbackId } = useSharedQueryStates();
  const [value, setValue] = useState(defaultValue?.id || feedbackId || "");
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const userSelectedValueRef = useRef<string | null>(null);

  const {
    feedback,
    loading,
    error: loadingError,
  } = useFeedbackList(searchTerm);

  // Fetch specific feedback when we have feedbackId but no defaultValue, or when defaultValue has id but no title (draft case)
  const shouldFetchFeedback =
    (!defaultValue && feedbackId) || (defaultValue?.id && !defaultValue.title);
  const feedbackIdToFetch = shouldFetchFeedback
    ? defaultValue?.id || feedbackId || null
    : null;
  const { feedback: specificFeedback } = useFeedback(feedbackIdToFetch);

  // Update value when defaultValue or feedbackId changes
  // Prioritize defaultValue over feedbackId from query state
  // Don't override if user has manually selected a value that matches
  useEffect(() => {
    const newValue = defaultValue?.id || feedbackId || "";
    // If user selected this value, don't reset it
    if (userSelectedValueRef.current === newValue && value === newValue) {
      return;
    }
    // Only update if the value actually changed
    if (newValue !== value) {
      setValue(newValue);
      // Clear the ref when setting from props (draft/query state)
      if (newValue && newValue !== userSelectedValueRef.current) {
        userSelectedValueRef.current = null;
      }
    }
  }, [defaultValue?.id, feedbackId, value]);

  useEffect(() => {
    if (!open) {
      setSearchTerm("");
    }
  }, [open]);

  const items = useMemo(
    () =>
      feedback.map((item) => ({
        ...item,
        keywords: item.slug ? [item.slug, item.slug.replace(/-/g, " ")] : [],
      })),
    [feedback],
  );

  const selectedLabel = useMemo(() => {
    if (!value) return "";

    // If we have a defaultValue and it matches, use its title (even if empty, we'll fall through)
    if (defaultValue && defaultValue.id === value && defaultValue.title) {
      return defaultValue.title;
    }

    // If we have a specifically fetched feedback item and it matches, use its title
    if (specificFeedback && specificFeedback.id === value) {
      return specificFeedback.title;
    }

    // Otherwise look in the loaded items from search
    const selected = items.find((item) => item.id === value);
    if (selected?.title) {
      return selected.title;
    }

    // If we have a value but no title yet (loading), return empty to show placeholder
    // This prevents flashing - we'll show placeholder until title loads
    return "";
  }, [items, value, defaultValue, specificFeedback]);

  return (
    <>
      <input type="hidden" name="feedbackId" value={value} />
      <Popover modal={true} open={open && !disabled} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          {/** biome-ignore lint/a11y/useSemanticElements: false positive */}
          <Button
            id={id}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              "w-full justify-between border-input bg-background px-3 font-normal outline-none outline-offset-0 hover:bg-background focus-visible:outline-[3px]",
              error && !value && "border-destructive",
            )}
          >
            <span className={cn("truncate", !value && "text-muted-foreground")}>
              {selectedLabel || "Search feature requests"}
            </span>
            <ChevronDownIcon
              size={16}
              className="shrink-0 text-muted-foreground/80"
              aria-hidden="true"
            />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="w-full min-w-[var(--radix-popper-anchor-width)] max-w-sm border-input p-0"
          align="start"
        >
          <Command>
            <CommandInput
              autoFocus
              value={searchTerm}
              onValueChange={setSearchTerm}
              placeholder="What feature request are you looking for?"
            />
            <CommandList>
              {loading && (
                <CommandEmpty>
                  <span className="flex items-center justify-center gap-2 py-4">
                    <Loader2Icon className="size-4 animate-spin" />
                    Searching...
                  </span>
                </CommandEmpty>
              )}
              {!loading && !items.length && (
                <CommandEmpty>
                  {loadingError
                    ? "Failed to load feedback."
                    : "No feedback found."}
                </CommandEmpty>
              )}
              <CommandGroup>
                {items.map((item) => (
                  <CommandItem
                    key={item.id}
                    value={item.id}
                    keywords={item.keywords}
                    onSelect={() => {
                      const newValue = value === item.id ? "" : item.id;
                      userSelectedValueRef.current = newValue || null;
                      setValue(newValue);
                      setFeedbackId(newValue);
                      onChange?.(newValue);
                      setOpen(false);
                    }}
                  >
                    <div className="line-clamp-2 flex w-full min-w-0 flex-col">
                      {item.title}
                    </div>
                    {value === item.id && (
                      <CheckIcon size={16} className="ml-auto" />
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <p className="text-muted-foreground text-xs">
        Can&apos;t find what you&apos;re looking for?{" "}
        <button
          type="button"
          className="cursor-pointer font-medium text-primary underline"
          onClick={() => setFormState("feedback")}
        >
          Add a new feature request
        </button>
      </p>
    </>
  );
}
