"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "./theme-provider";

/** Header toggle between dark and light. Saved in this browser; the full selector lives in dashboard settings. */
export function ThemeToggle() {
  const { resolved, setPreference } = useTheme();
  const next = resolved === "dark" ? "light" : "dark";
  const Icon = resolved === "dark" ? Sun : Moon;
  return (
    <button
      type="button"
      onClick={() => setPreference(next)}
      aria-label={`Switch to ${next} theme`}
      className="grid h-10 w-10 place-items-center rounded-control text-ink-2 transition-colors duration-150 ease-vault hover:bg-line/10 hover:text-ink"
    >
      <Icon size={18} strokeWidth={1.5} aria-hidden />
    </button>
  );
}
