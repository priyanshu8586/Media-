"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ArrowRight, ClipboardPaste, Info, X } from "lucide-react";
import { FormEvent, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PlatformMark } from "@/components/ui/platform-mark";
import { PLATFORM_LABEL, type MediaResult, type PlatformId } from "@/lib/types";
import { ResultCard } from "./result-card";

const PLATFORMS: PlatformId[] = ["youtube", "instagram", "facebook", "pinterest"];

const EXAMPLES: Record<PlatformId, string> = {
  youtube: "youtube.com/watch?v=… , youtu.be/… or a Shorts link",
  instagram: "instagram.com/p/… or instagram.com/reel/…",
  facebook: "facebook.com/watch/?v=… , a /videos/ link or fb.watch/…",
  pinterest: "pinterest.com/pin/… or pin.it/…",
};

type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; code: string; message: string }
  | { status: "done"; media: MediaResult };

/** Display-only hint. The server is the authority on what is valid. */
function guessPlatform(value: string): PlatformId | null {
  const v = value.toLowerCase();
  if (/(^|[/.@])(youtube\.com|youtu\.be)/.test(v)) return "youtube";
  if (/(^|[/.@])(instagram\.com|instagr\.am)/.test(v)) return "instagram";
  if (/(^|[/.@])(facebook\.com|fb\.watch)/.test(v)) return "facebook";
  if (/(^|[/.@])(pinterest\.[a-z.]+|pin\.it)/.test(v)) return "pinterest";
  return null;
}

export function Analyzer() {
  const [value, setValue] = useState("");
  const [hint, setHint] = useState<PlatformId | null>(null);
  const [state, setState] = useState<State>({ status: "idle" });
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = useId();
  const helpId = useId();

  const detected = guessPlatform(value);
  const active = detected ?? hint;

  async function analyze(raw: string) {
    const url = raw.trim();
    if (!url) {
      setState({ status: "error", code: "INVALID_URL", message: "Paste a link to continue." });
      inputRef.current?.focus();
      return;
    }
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setState({
          status: "error",
          code: data?.error?.code ?? "INTERNAL",
          message: data?.error?.message ?? "Something went wrong. Please try again.",
        });
        return;
      }
      setState({ status: "done", media: data.media as MediaResult });
    } catch {
      setState({
        status: "error",
        code: "NETWORK",
        message: "Couldn't reach MediaVault. Check your connection and try again.",
      });
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    setNotice(null);
    void analyze(value);
  }

  async function paste() {
    setNotice(null);
    try {
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setNotice("Your clipboard is empty. Copy a link first.");
        return;
      }
      setValue(text.trim());
      inputRef.current?.focus();
    } catch {
      setNotice("Your browser blocked clipboard access. Paste with Ctrl+V or ⌘V instead.");
      inputRef.current?.focus();
    }
  }

  function clear() {
    setValue("");
    setNotice(null);
    setState({ status: "idle" });
    inputRef.current?.focus();
  }

  const loading = state.status === "loading";

  return (
    <div>
      <form onSubmit={onSubmit} noValidate aria-describedby={helpId}>
        <label htmlFor={inputId} className="sr-only">
          Media link
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <input
              ref={inputRef}
              id={inputId}
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="Paste a YouTube, Instagram, Facebook or Pinterest link"
              className="field h-14 pr-12 text-[16px]"
              aria-invalid={state.status === "error" || undefined}
            />
            {value && (
              <button
                type="button"
                onClick={clear}
                aria-label="Clear link"
                className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-control text-ink-3 hover:text-ink"
              >
                <X size={18} strokeWidth={1.5} aria-hidden />
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <Button type="button" variant="secondary" size="lg" onClick={paste} icon={<ClipboardPaste size={18} strokeWidth={1.5} aria-hidden />}>
              Paste URL
            </Button>
            <Button type="submit" size="lg" loading={loading} className="flex-1 sm:flex-none" icon={!loading ? <ArrowRight size={18} strokeWidth={1.5} aria-hidden /> : undefined}>
              {loading ? "Analyzing" : "Analyze Media"}
            </Button>
          </div>
        </div>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="Supported platforms">
        {PLATFORMS.map((p) => {
          const selected = active === p;
          return (
            <button
              key={p}
              type="button"
              aria-pressed={selected}
              onClick={() => {
                setHint((h) => (h === p ? null : p));
                inputRef.current?.focus();
              }}
              className={`flex h-10 items-center gap-2 rounded-control border pl-1.5 pr-3 text-[14px] transition-colors duration-150 ease-vault ${
                selected ? "border-primary bg-primary/10 text-ink" : "border-line/15 text-ink-2 hover:border-line/30 hover:text-ink"
              }`}
            >
              <PlatformMark platform={p} size={28} />
              {PLATFORM_LABEL[p]}
            </button>
          );
        })}
      </div>
      <p id={helpId} className="mt-3 min-h-[22px] text-[13px] text-ink-3">
        {active ? `Accepted ${PLATFORM_LABEL[active]} links: ${EXAMPLES[active]}` : "Only links to single items are accepted. Nothing private, and nothing that needs a login."}
      </p>

      <div aria-live="polite" className="mt-6">
        {notice && (
          <p className="mb-4 flex items-start gap-2 text-[14px] text-ink-2">
            <Info size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
            {notice}
          </p>
        )}
        <AnimatePresence mode="wait" initial={false}>
          {state.status === "loading" && (
            <motion.div
              key="loading"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-panel border border-line/10 bg-surface p-5"
              role="status"
            >
              <div className="flex gap-4">
                <div className="aspect-video w-32 shrink-0 rounded-card bg-raised sm:w-48" />
                <div className="flex-1 space-y-3 pt-1">
                  <div className="h-4 w-3/4 rounded bg-raised" />
                  <div className="h-3 w-1/3 rounded bg-raised" />
                </div>
              </div>
              <div className="sweep relative mt-5 h-0.5 overflow-hidden rounded bg-line/10">
                <span className="absolute inset-y-0 left-0 w-1/4 rounded bg-primary" />
              </div>
              <p className="mt-3 text-[13px] text-ink-2">Checking the link and asking the platform&apos;s official API…</p>
            </motion.div>
          )}

          {state.status === "error" && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              role="alert"
              className="flex items-start gap-3 rounded-card border border-line/15 bg-surface p-4"
            >
              {state.code === "NOT_CONFIGURED" ? (
                <Info size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-warn" aria-hidden />
              ) : (
                <AlertTriangle size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-danger" aria-hidden />
              )}
              <div>
                <p className="text-ink">
                  {state.code === "NOT_CONFIGURED"
                    ? "This platform isn't connected yet"
                    : state.code === "RATE_LIMITED"
                      ? "Slow down for a moment"
                      : "That link didn't work"}
                </p>
                <p className="mt-1 text-[14px] text-ink-2">{state.message}</p>
              </div>
            </motion.div>
          )}

          {state.status === "done" && (
            <motion.div
              key="done"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            >
              <ResultCard media={state.media} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
