"use client";
import { useTheme } from "next-themes";
import { Moon, Sun, Laptop } from "lucide-react";

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  const isActive = (value: typeof theme) =>
    value === theme
      ? "bg-neutral-100 dark:bg-neutral-700 text-neutral-900 dark:text-neutral-100"
      : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100";

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label="System theme"
        onClick={() => setTheme("system")}
        className={`rounded-full p-1.5 transition-colors ${isActive("system")}`}
      >
        <Laptop className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Light theme"
        onClick={() => setTheme("light")}
        className={`rounded-full p-1.5 transition-colors ${isActive("light")}`}
      >
        <Sun className="size-4" />
      </button>
      <button
        type="button"
        aria-label="Dark theme"
        onClick={() => setTheme("dark")}
        className={`rounded-full p-1.5 transition-colors ${isActive("dark")}`}
      >
        <Moon className="size-4" />
      </button>
    </div>
  );
}
