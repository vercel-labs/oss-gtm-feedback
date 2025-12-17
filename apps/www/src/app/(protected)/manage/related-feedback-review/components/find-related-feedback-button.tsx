"use client";

import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function FindRelatedFeedbackButton() {
  const [isRunning, setIsRunning] = useState(false);
  const router = useRouter();

  const handleFindRelated = async () => {
    setIsRunning(true);
    try {
      const response = await fetch("/api/related-feedback/find", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Failed to start workflow");
      }

      const data = await response.json();
      if (data.success) {
        // Poll for results
        setTimeout(() => {
          router.refresh();
        }, 2000);
      }
    } catch (error) {
      console.error("Error starting find related feedback workflow:", error);
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Button onClick={handleFindRelated} disabled={isRunning}>
      {isRunning ? "Finding Related Feedback..." : "Find Related Feedback"}
    </Button>
  );
}
