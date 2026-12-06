"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ThemePreference } from "@/lib/types";

interface ThemeContextValue {
  preference: ThemePreference;
  resolved: "dark" | "light";
  setPreference: (p: ThemePreference) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);
const KEY = "mv-theme";

function systemTheme(): "dark" | "light" {
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function readStored(): ThemePreference {
  try {
    const v = localStorage.getItem(KEY);
    return v === "dark" || v === "light" ? v : "system";
  } catch {
    return "system";
  }
}

export function ThemeProvider({
  children,
  accountPreference,
}: {
  children: React.ReactNode;
  /** Theme saved on the signed-in user's profile, if any. */
  accountPreference?: ThemePreference;
}) {
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [resolved, setResolved] = useState<"dark" | "light">("dark");

  const apply = useCallback((p: ThemePreference) => {
    const next = p === "system" ? systemTheme() : p;
    document.documentElement.setAttribute("data-theme", next);
    setResolved(next);
  }, []);

  useEffect(() => {
    const initial = accountPreference ?? readStored();
    setPreferenceState(initial);
    apply(initial);
    if (accountPreference) {
      try {
        if (accountPreference === "system") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, accountPreference);
      } catch {
        /* storage unavailable */
      }
    }
  }, [accountPreference, apply]);

  useEffect(() => {
    if (preference !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => apply("system");
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [preference, apply]);

  const setPreference = useCallback(
    (p: ThemePreference) => {
      setPreferenceState(p);
      apply(p);
      try {
        if (p === "system") localStorage.removeItem(KEY);
        else localStorage.setItem(KEY, p);
      } catch {
        /* storage unavailable */
      }
    },
    [apply],
  );

  const value = useMemo(() => ({ preference, resolved, setPreference }), [preference, resolved, setPreference]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
