"use client";

import { Button } from "@/components/ui/button";
import useSharedQueryStates from "@/hooks/use-shared-query-states";

export default function EmptyStateCta() {
  const { setModalState, setFormState } = useSharedQueryStates();

  const handleClick = () => {
    setModalState("open");
    setFormState("feedback");
  };

  return (
    <Button
      variant="outline"
      onClick={handleClick}
      className="mt-4 cursor-pointer rounded-xl text-muted-foreground shadow-sm"
    >
      Create Feedback
    </Button>
  );
}
