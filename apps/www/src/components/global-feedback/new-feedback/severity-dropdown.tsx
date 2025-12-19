"use client";

import { useId } from "react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Severity } from "@feedback/db/types";
import { cn } from "@/lib/utils";

const getSeverityColorIndicator = (severity: string) => {
  switch (severity.toLowerCase()) {
    case "low":
      return "bg-green-500";
    case "medium":
      return "bg-yellow-500";
    case "high":
      return "bg-red-500";
    default:
      return "bg-gray-400";
  }
};

export function SeverityDropdown({
  disabled: _disabled,
  defaultValue,
  error,
  onChange,
}: {
  disabled: boolean;
  defaultValue?: Severity;
  error?: string;
  onChange?: (value: Severity) => void;
}) {
  const id = useId();

  return (
    <Select
      defaultValue={defaultValue ?? "low"}
      name="severity"
      onValueChange={(value) => onChange?.(value as Severity)}
    >
      <SelectTrigger
        id={id}
        className={cn("min-w-48", error && "border-destructive")}
      >
        <SelectValue placeholder="Select severity" />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectItem value="low">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "size-2 rounded-full",
                getSeverityColorIndicator("low"),
              )}
            />
            Nice to Have
          </div>
        </SelectItem>
        <SelectItem value="medium">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "size-2 rounded-full",
                getSeverityColorIndicator("medium"),
              )}
            />
            Significant Pain
          </div>
        </SelectItem>
        <SelectItem value="high">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "size-2 rounded-full",
                getSeverityColorIndicator("high"),
              )}
            />
            Dealbreaker
          </div>
        </SelectItem>
      </SelectContent>
    </Select>
  );
}
