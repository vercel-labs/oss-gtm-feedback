import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Unlink } from "lucide-react";
import { removeRelatedFeedback } from "@/lib/actions/feedback";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useState } from "react";

interface Props {
  feedbackId: string;
  creator: string;
}
export default function RemoveFeedbackModal({ feedbackId, creator }: Props) {
  const [open, setOpen] = useState(false);
  const handleOpenChange = (open: boolean) => {
    setOpen(open);
  };
  return (
    <Modal
      open={open}
      centerTitle={false}
      showCloseIcon={false}
      isSubmitButtonDestructive
      action={removeRelatedFeedback}
      submitButton="Remove Feedback"
      onOpenChange={handleOpenChange}
      loadingButtonText="Removing..."
      trigger={
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              size="icon"
              onClick={() => setOpen(true)}
              className="flex cursor-pointer bg-white/5 items-center gap-2 rounded-full px-3 py-1 hover:bg-white/10 max-w-64"
            >
              <Unlink className="size-4 text-amber-300" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Remove Related Feedback</p>
          </TooltipContent>
        </Tooltip>
      }
      title="Remove Related Feedback"
      description="Are you sure you want to remove the related feedback? This action cannot be undone."
    >
      <input type="hidden" name="feedbackId" value={feedbackId} />
      <input type="hidden" name="creator" value={creator} />
    </Modal>
  );
}
