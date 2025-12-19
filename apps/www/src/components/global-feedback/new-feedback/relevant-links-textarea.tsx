/** biome-ignore-all lint/a11y/useKeyWithClickEvents: custom text area logic */
/** biome-ignore-all lint/a11y/noStaticElementInteractions: custom text area logic */

"use client";

import { LinkIcon, XIcon } from "lucide-react";
import { useId, useRef, useState } from "react";

import { Label } from "@/components/ui/label";
import { getCleanDomainLabel, getDomainIcon } from "@/lib/domain-icons";
import { cn } from "@/lib/utils";

type RelevantLinksTextareaProps = {
  name?: string;
  defaultLinks?: string[];
  description?: string;
  placeholder?: string;
  className?: string;
  onChange?: (links: string[]) => void;
};

export default function RelevantLinksTextarea({
  name,
  defaultLinks = [],
  description = "Add any relevant links that provide additional context (e.g., Slack, Notion, Gong).",
  placeholder = "Paste or type a link, then press Enter",
  className,
  onChange,
}: RelevantLinksTextareaProps) {
  const id = useId();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [links, setLinks] = useState<string[]>(() => {
    const normalizedDefaults = defaultLinks.map(normalizeLink).filter(isString);
    return normalizedDefaults.length
      ? Array.from(new Set(normalizedDefaults))
      : [];
  });
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleAddLinks = (rawValue: string) => {
    const candidates = parseInput(rawValue);
    if (!candidates.length) return;

    const normalized = candidates.map(normalizeLink).filter(isString);
    if (!normalized.length) {
      setError("Enter a valid link before pressing Enter.");
      return;
    }

    const next = new Set(links);
    let added = false;

    for (const link of normalized) {
      if (next.has(link)) {
        continue;
      }
      next.add(link);
      added = true;
    }

    if (!added) {
      setError("Link already added.");
      return;
    }

    const result = Array.from(next);
    setLinks(result);
    setValue("");
    setError(null);
    onChange?.(result);
  };

  const handleKeyDown: React.KeyboardEventHandler<HTMLTextAreaElement> = (
    event,
  ) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleAddLinks(value);
    }

    if (event.key === "Backspace" && !value && links.length) {
      event.preventDefault();
      const next = links.slice(0, -1);
      setLinks(next);
      onChange?.(next);
    }
  };

  const handlePaste: React.ClipboardEventHandler<HTMLTextAreaElement> = (
    event,
  ) => {
    const clipboard = event.clipboardData.getData("text");
    if (!clipboard) return;
    event.preventDefault();
    handleAddLinks(clipboard);
  };

  const handleRemove = (link: string) => {
    const next = links.filter((item) => item !== link);
    setLinks(next);
    onChange?.(next);
  };

  return (
    <div className={cn("mt-4 space-y-2", className)}>
      <Label htmlFor={id}>Relevant Links</Label>
      {links.length > 0 && (
        <input type="hidden" name="externalLinks" value={links.join(",")} />
      )}
      <div
        className="flex min-h-16 w-full cursor-text rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs transition-[color,box-shadow] focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50"
        onClick={(e) => {
          // don't focus if clicking on a button or link
          if (
            e.target instanceof HTMLButtonElement ||
            e.target instanceof HTMLAnchorElement
          ) {
            return;
          }
          textareaRef.current?.focus();
        }}
      >
        <div className="flex flex-1 flex-wrap items-start gap-2">
          {links.map((link) => {
            const DomainIcon = getDomainIcon(link);
            const cleanLabel = getCleanDomainLabel(link);
            return (
              <span
                key={link}
                className="group inline-flex items-center gap-1 rounded-full bg-muted px-2 py-1 font-medium text-muted-foreground text-xs"
              >
                {DomainIcon ? (
                  <DomainIcon className="size-3 flex-shrink-0" />
                ) : (
                  <LinkIcon className="size-3 flex-shrink-0" />
                )}
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="max-w-[180px] truncate text-foreground underline-offset-2 hover:underline"
                >
                  {cleanLabel}
                </a>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemove(link);
                  }}
                  className="text-muted-foreground/80 transition-opacity hover:text-foreground"
                  aria-label={`Remove link ${link}`}
                >
                  <XIcon className="size-3" aria-hidden="true" />
                </button>
              </span>
            );
          })}

          <textarea
            id={id}
            ref={textareaRef}
            value={value}
            placeholder={links.length ? "" : placeholder}
            rows={links.length ? 1 : 2}
            onChange={(event) => {
              setValue(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            className="min-h-[1.5rem] flex-1 resize-none border-none bg-transparent p-0 text-sm outline-none placeholder:text-muted-foreground"
            aria-invalid={Boolean(error)}
          />
        </div>
      </div>
      <div className="text-muted-foreground text-xs">
        {error ? (
          <span className="text-destructive">{error}</span>
        ) : (
          description
        )}
      </div>
      {name ? (
        <input type="hidden" name={name} value={links.join("\n")} />
      ) : null}
    </div>
  );
}

function parseInput(value: string) {
  return value
    .split(/[\n,\s]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function normalizeLink(link: string) {
  const trimmed = link.trim();
  if (!trimmed) return null;

  const withProtocol = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const url = new URL(withProtocol);
    if (!url.hostname) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function isString(value: string | null): value is string {
  return typeof value === "string" && value.length > 0;
}
