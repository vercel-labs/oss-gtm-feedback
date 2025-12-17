import { cva, type VariantProps } from "class-variance-authority";
import type * as React from "react";

import { severityIcons, severityLabels } from "@/lib/constants";
import type { Severity } from "@feedback/db/types";
import { cn } from "@/lib/utils";

const severityBadgeVariants = cva(
  "inline-flex min-w-max items-center rounded-md gap-1 text-xs font-medium transition-colors",
  {
    variants: {
      severity: {
        low: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
        medium:
          "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300",
        high: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
      },
      size: {
        default: "px-1.5 py-0.5 text-xs",
        sm: "px-1.5 py-0.5 text-xs",
        lg: "px-2 py-1 text-sm",
      },
    },
    defaultVariants: {
      severity: "low",
      size: "default",
    },
  },
);

export interface SeverityBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof severityBadgeVariants> {
  children?: React.ReactNode;
  severity: Severity;
}

function SeverityBadge({
  className,
  severity,
  size,
  children,
  ...props
}: SeverityBadgeProps) {
  return (
    <span
      className={cn(severityBadgeVariants({ severity, size }), className)}
      {...props}
    >
      {children ?? (
        <>
          {severityIcons[severity]}
          {severityLabels[severity]}
        </>
      )}
    </span>
  );
}

export { SeverityBadge, severityBadgeVariants };
