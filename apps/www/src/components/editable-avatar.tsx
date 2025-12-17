"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { type ChangeEvent, useRef, useState } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { removeAvatar, uploadAvatar } from "@/lib/actions/user";
import { cn, getInitials } from "@/lib/utils";

export function EditableAvatar({
  currentAvatar,
  userName,
  className,
}: {
  currentAvatar: string | null;
  userName: string;
  className?: string;
}) {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const { execute: executeUpload } = useAction(uploadAvatar, {
    onSuccess: () => {
      toast.success("Avatar uploaded successfully");
      router.refresh();
      handleClose();
    },
    onError: ({ error }) => {
      console.error("Avatar upload failed:", error);
      toast.error("Failed to upload avatar");
    },
  });

  const { execute: executeRemove } = useAction(removeAvatar, {
    onSuccess: () => {
      toast.success("Avatar removed successfully");
      router.refresh();
      handleClose();
    },
    onError: ({ error }) => {
      console.error("Avatar remove failed:", error);
      toast.error("Failed to remove avatar");
    },
  });

  const handleFileSelect = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      // validate file type
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }

      // validate file size (5MB max)
      if (file.size > 5 * 1024 * 1024) {
        toast.error("File size must be less than 5MB");
        return;
      }

      setSelectedFile(file);

      // create preview URL
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUpload = () => {
    fileInputRef.current?.click();
  };

  const handleSave = async (file: File | null) => {
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      executeUpload(formData);
    } else {
      executeRemove();
    }
  };

  const handleRemoveAvatar = async () => {
    setIsLoading(true);
    try {
      await handleSave(null); // null means remove avatar
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveChanges = async () => {
    setIsLoading(true);
    try {
      await handleSave(selectedFile);
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    if (!isLoading) {
      setIsEditorOpen(false);
      setSelectedFile(null);
      setPreviewUrl(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    }
  };

  const displayAvatar = previewUrl || currentAvatar;
  const hasChanges = selectedFile !== null;

  return (
    <Modal
      centerTitle={false}
      showCloseIcon={false}
      open={isEditorOpen}
      showCancelButton={false}
      onOpenChange={setIsEditorOpen}
      title="Edit Avatar"
      description="Upload a new avatar image or remove your current one."
      trigger={
        <button
          type="button"
          className={cn(
            "relative mx-auto block size-20 cursor-pointer p-0",
            className,
          )}
        >
          <Avatar className="size-full transition-all">
            <AvatarImage src={currentAvatar ?? undefined} />
            <AvatarFallback className="bg-gray-200 text-2xl">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute right-0 bottom-0 flex size-6 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800 ring-2 ring-sidebar">
            <Pencil className="size-4 text-neutral-800 dark:text-neutral-100" />
          </div>
        </button>
      }
      footerContent={
        <div className="flex w-full justify-between">
          {currentAvatar && (
            <Button
              variant="destructive"
              onClick={handleRemoveAvatar}
              disabled={isLoading}
              className="flex items-center gap-2"
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          )}
          <div className="ml-auto flex space-x-2">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSaveChanges}
              disabled={!hasChanges || isLoading}
            >
              {isLoading ? "Saving..." : "Save"}
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col items-center py-12">
        <button
          type="button"
          disabled={isLoading}
          className="relative cursor-pointer overflow-hidden rounded-full"
          onClick={handleUpload}
        >
          <Avatar className="size-32">
            <AvatarImage src={displayAvatar ?? undefined} />
            <AvatarFallback className="text-2xl">
              {getInitials(userName)}
            </AvatarFallback>
          </Avatar>
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 font-bold text-white">
            Change
          </div>
        </button>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
      />
    </Modal>
  );
}
