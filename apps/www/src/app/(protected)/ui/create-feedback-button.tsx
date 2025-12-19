"use client";

import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import useSharedQueryStates from "@/hooks/use-shared-query-states";

export default function CreateFeedbackButton() {
  const { setModalState, setFormState } = useSharedQueryStates();

  const handleClick = () => {
    setModalState("open");
    setFormState("feedback");
  };

  return (
    <div className="mx-auto max-w-max rounded-full bg-gradient-to-r from-gray-500/40 via-gray-300/60 to-gray-500/40 dark:from-gray-600/30 dark:via-gray-500/40 dark:to-gray-600/30 p-[1px] transition-all duration-300 hover:scale-[1.02] hover:from-gray-400/50 hover:via-gray-200/70 hover:to-gray-400/50 dark:hover:from-gray-500/40 dark:hover:via-gray-400/50 dark:hover:to-gray-500/40 active:scale-[0.98]">
      <Button
        onClick={handleClick}
        className="flex w-max cursor-pointer items-center gap-2 rounded-full bg-gradient-to-r from-[#1a1a1a] via-[#252525] to-[#1a1a1a] dark:from-[#2a2a2a] dark:via-[#353535] dark:to-[#2a2a2a] p-6 transition-all duration-300 hover:from-[#252525] hover:via-[#303030] hover:to-[#252525] dark:hover:from-[#353535] dark:hover:via-[#404040] dark:hover:to-[#353535]"
      >
        <div className="relative flex w-full items-center justify-between gap-3">
          <PlusIcon className="size-4 text-white/90" />
          <p className="font-medium text-sm text-white/90">Add Feedback</p>
        </div>
      </Button>
    </div>
  );
}
