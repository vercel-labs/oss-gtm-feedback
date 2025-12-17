import { Badge } from "@/components/ui/badge";
import type { InsightSection } from "@/lib/area-insights/schema";

export function ImportanceBadge({
  importance,
}: {
  importance: InsightSection["importance"];
}) {
  if (importance === "critical") {
    return (
      <Badge className="bg-red-500/10 text-[10px] font-medium uppercase tracking-wide text-red-600 dark:bg-red-500/10 dark:text-red-300">
        Critical
      </Badge>
    );
  }

  if (importance === "warning") {
    return (
      <Badge className="bg-amber-500/10 text-[10px] font-medium uppercase tracking-wide text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
        Warning
      </Badge>
    );
  }

  return (
    <Badge className="bg-blue-500/10 text-[10px] font-medium uppercase tracking-wide text-blue-700 dark:bg-blue-500/10 dark:text-blue-300">
      Info
    </Badge>
  );
}
