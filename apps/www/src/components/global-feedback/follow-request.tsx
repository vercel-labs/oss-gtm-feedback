import { Info } from "lucide-react";
import { useId } from "react";

import useSharedQueryStates from "@/hooks/use-shared-query-states";

import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { Tooltip, TooltipContent, TooltipTrigger } from "../ui/tooltip";

export default function FollowRequest() {
  const id = useId();
  const { followRequest, setFollowRequest } = useSharedQueryStates();

  return (
    <div className="flex w-full items-center gap-2">
      <Tooltip>
        <TooltipTrigger className="flex items-center gap-1">
          <Info size={16} className="text-muted-foreground" />
          <Label htmlFor={id} className="text-muted-foreground text-sm">
            Follow Request
          </Label>
        </TooltipTrigger>
        <TooltipContent>Get alerted when this is shipped</TooltipContent>
      </Tooltip>
      <Switch
        id={id}
        checked={followRequest === "true"}
        onCheckedChange={(checked) =>
          setFollowRequest(checked ? "true" : "false")
        }
        className="data-[state=checked]:[&_span]:rtl:-translate-x-3.5 h-5 w-8 [&_span]:size-4 data-[state=checked]:[&_span]:translate-x-3.5 data-[state=unchecked]:[&_span]:translate-x-0.5"
      />
    </div>
  );
}
