import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { User } from "@feedback/db/types";
import { cn } from "@/lib/utils";

import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";

interface Props {
  user: User;
  className?: string;
  showTooltip?: boolean;
  align?: "start" | "end" | "center";
}
export default function UserAvatar({
  user,
  className,
  align = "center",
  showTooltip = true,
}: Props) {
  return showTooltip ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <Avatar className={cn("size-5", className)}>
          <AvatarImage src={user.avatar ?? ""} alt={`${user.name} logo`} />
          <AvatarFallback className="font-medium text-xs">
            {user.name?.charAt(0).toUpperCase() ?? "?"}
          </AvatarFallback>
        </Avatar>
      </TooltipTrigger>
      <TooltipContent align={align}>{user.name}</TooltipContent>
    </Tooltip>
  ) : (
    <Avatar className={cn("size-5", className)}>
      <AvatarImage src={user.avatar ?? ""} alt={`${user.name} logo`} />
      <AvatarFallback className="font-medium text-xs">
        {user.name?.charAt(0).toUpperCase() ?? "?"}
      </AvatarFallback>
    </Avatar>
  );
}
