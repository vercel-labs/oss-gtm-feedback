import { Blend, MessageSquare } from "lucide-react";
import { useId } from "react";

import useSharedQueryStates from "@/hooks/use-shared-query-states";
import { cn } from "@/lib/utils";

import { Label } from "../ui/label";
import { RadioGroup, RadioGroupItem } from "../ui/radio-group";

type OptionDetail = {
  value: "feedback" | "request";
  title: string;
  description: string;
  Icon: React.ReactNode;
  contentAlign: "center" | "start";
};

const optionDetails: OptionDetail[] = [
  {
    value: "feedback",
    title: "Create new feedback",
    description:
      "Feedback is tied to feature requests that come from customer pain",
    Icon: <Blend size={24} className="text-muted-foreground" />,
    contentAlign: "center",
  },
  {
    value: "request",
    title: "Create a new feature request",
    description: "A feature request is a generic description of an ask",
    Icon: <MessageSquare size={24} className="text-muted-foreground" />,
    contentAlign: "start",
  },
];

export default function DefaultState() {
  const { formState, setFormState } = useSharedQueryStates();
  const baseId = useId();

  return (
    <RadioGroup
      className="gap-2"
      value={formState}
      onValueChange={(value) => setFormState(value as "feedback" | "request")}
      aria-label="Select a form state"
    >
      {optionDetails.map(
        ({ value, title, description, Icon, contentAlign }) => {
          const optionId = `${baseId}-${value}`;
          const descriptionId = `${optionId}-description`;
          const isSelected = formState === value;

          return (
            <Label
              key={value}
              htmlFor={optionId}
              className={cn(
                "relative flex w-full cursor-pointer items-start gap-2 rounded-md border border-input p-4 shadow-xs outline-none transition-colors hover:border-muted-foreground/40 has-data-[state=checked]:border-primary/50",
                isSelected && "border-primary bg-muted/40",
              )}
            >
              <RadioGroupItem
                value={value}
                id={optionId}
                aria-describedby={descriptionId}
                className="order-1 after:absolute after:inset-0"
              />
              <div
                className={cn(
                  "flex grow gap-3",
                  contentAlign === "center" ? "items-center" : "items-start",
                )}
              >
                <div className="flex size-8 min-w-8 items-center justify-center rounded-full bg-black/5 p-2">
                  {Icon}
                </div>
                <div className="grid grow gap-2">
                  <span className="font-medium leading-tight">{title}</span>
                  <p
                    id={descriptionId}
                    className="text-muted-foreground text-xs"
                  >
                    {description}
                  </p>
                </div>
              </div>
            </Label>
          );
        },
      )}
    </RadioGroup>
  );
}
