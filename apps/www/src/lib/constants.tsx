import {
  CircleDashed,
  CircleOff,
  OctagonAlert,
  Ship,
  TriangleAlert,
  Wand,
} from "lucide-react";

import type { FeedbackStatus, Severity } from "@feedback/db/types";
import { type ReactNode } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const severityLabels: Record<Severity, string> = {
  low: "Nice to Have",
  medium: "Significant Pain",
  high: "Dealbreaker",
};

export const severityIcons: Record<Severity, React.ReactNode> = {
  low: <Wand size={14} className="text-green-700" />,
  medium: <TriangleAlert size={14} className="text-amber-700" />,
  high: <OctagonAlert size={14} className="text-red-700" />,
};

export const statusIcons: Record<FeedbackStatus, ReactNode> = {
  open: (
    <Tooltip>
      <TooltipTrigger>
        <CircleDashed className="size-4 text-blue-700 inline-flex mr-1 mb-0.5 " />
      </TooltipTrigger>
      <TooltipContent>
        <p>Open</p>
      </TooltipContent>
    </Tooltip>
  ),
  shipped: (
    <Tooltip>
      <TooltipTrigger>
        <Ship className="size-4 text-green-700 inline-flex mr-1 mb-0.5" />
      </TooltipTrigger>
      <TooltipContent>
        <p>Shipped</p>
      </TooltipContent>
    </Tooltip>
  ),
  deprioritized: (
    <Tooltip>
      <TooltipTrigger>
        <CircleOff className="size-4 inline-flex mr-1 mb-0.5" />
      </TooltipTrigger>
      <TooltipContent>
        <p>Deprioritized</p>
      </TooltipContent>
    </Tooltip>
  ),
};
