"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";

const LOADING_MESSAGES = [
  "Gathering open feature requests...",
  "Fetching account data from Salesforce...",
  "Analyzing severity patterns...",
  "Identifying critical dealbreakers...",
  "Computing segment concentrations...",
  "Calculating ARR at risk...",
  "Evaluating execution status...",
  "Detecting recurring themes...",
  "Ranking by customer impact...",
  "Generating insights report...",
];

interface InsightsLoadingProps {
  isRegenerating?: boolean;
}

export function InsightsLoading({
  isRegenerating = false,
}: InsightsLoadingProps) {
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 4000); // Longer pause between messages

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center space-y-1 py-24">
      {/* Shimmer keyframes */}
      <style>
        {`
          @keyframes shimmer {
            0% {
              background-position: 200% 0;
            }
            100% {
              background-position: -200% 0;
            }
          }
          .shimmer-text {
            background: linear-gradient(
              90deg,
              #737373 0%,
              #737373 40%,
              #ffffff 50%,
              #737373 60%,
              #737373 100%
            );
            background-size: 200% 100%;
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            animation: shimmer 4.5s linear infinite;
          }
          .dark .shimmer-text {
            background: linear-gradient(
              90deg,
              #a3a3a3 0%,
              #a3a3a3 40%,
              #e5e5e5 50%,
              #a3a3a3 60%,
              #a3a3a3 100%
            );
            background-size: 200% 100%;
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            animation: shimmer 4.5s linear infinite;
          }
        `}
      </style>
      <h3 className="text-sm text-center font-medium text-foreground">
        {isRegenerating ? "Regenerating Insights" : "Generating Insights"}
      </h3>
      <div className="h-6 w-full max-w-sm text-center">
        <AnimatePresence mode="wait">
          <motion.p
            key={messageIndex}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            transition={{ duration: 0.275, ease: "easeOut" }}
            className="shimmer-text text-sm"
          >
            {LOADING_MESSAGES[messageIndex]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
