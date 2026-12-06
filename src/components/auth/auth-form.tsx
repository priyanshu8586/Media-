"use client";

import { AlertTriangle, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { getBrowserClient } from "@/lib/supabase/browser";

type Mode = "login" | "signup" | "reset";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function safeNext(next: string | undefined): string {
  return next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
}

export function AuthForm({ initialMode, next, notice }: { initialMode: Mode; next?: string; notice?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [success, setSuccess] = useState<string | null>(null);
  const emailId = useId();
  const passId = useId();

  const supabase = getBrowserClient();

  function validate(): boolean {
    const e: typeof errors = {};
    if (!EMAIL_RE.test(email.trim())) e.email = "Enter a valid email address.";
    if (mode !== "reset") {
      if (password.length < 8) e.password = "Use at least 8 characters.";
      else if (password.length > 128) e.password = "Use 128 characters or fewer.";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(ev: FormEvent) {
    ev.preventDefault();
    setSuccess(null);
    if (!validate()) return;
    if (!supabase) {
      setErrors({ form: "Accounts aren't set up on this server yet (Supabase keys are missing)." });
      return;
    }
    setBusy(true);
    setErrors({});
    const cleanEmail = email.trim().toLowerCase();
    const origin = window.location.origin;

    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email: cleanEmail, password });
        if (error) {
          setErrors({ form: "That email and password don't match." });
          return;
        }
        router.replace(safeNext(next));
        router.refresh();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: { emailRedirectTo: `${origin}/auth/callback` },
        });
        if (error) {
          setErrors({ form: error.message || "Couldn't create your account." });
          return;
        }
        if (data.session) {
          router.replace(safeNext(next));
          router.refresh();
        } else {
          setSuccess("Check your inbox for a confirmation link, then sign in.");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo: `${origin}/auth/callback?next=/dashboard/settings`,
        });
        if (error) {
          setErrors({ form: "Couldn't send the reset email. Please try again shortly." });
          return;
        }
        // Same message whether or not the account exists.
        setSuccess("If an account exists for that email, a reset link is on its way.");
      }
    } finally {
      setBusy(false);
    }
  }

  const title = mode === "login" ? "Sign in" : mode === "signup" ? "Create your account" : "Reset your password";

  return (
    <div className="w-full max-w-md rounded-panel border border-line/10 bg-surface p-6 sm:p-8">
      <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.02em]">{title}</h1>
      <p className="mt-2 text-[14px] text-ink-2">
        {mode === "login" && "Your history and settings are waiting."}
        {mode === "signup" && "An account keeps your history and theme across devices. It's optional. Analyzing links works without one."}
        {mode === "reset" && "We'll email you a link to choose a new password."}
      </p>

      {notice && (
        <p role="alert" className="mt-4 flex items-start gap-2 text-[14px] text-danger">
          <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor={emailId} className="mb-1.5 block text-[14px] text-ink">
            Email
          </label>
          <input
            id={emailId}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? `${emailId}-err` : undefined}
            className="field h-12"
          />
          {errors.email && (
            <p id={`${emailId}-err`} className="mt-1.5 text-[13px] text-danger">
              {errors.email}
            </p>
          )}
        </div>

        {mode !== "reset" && (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor={passId} className="text-[14px] text-ink">
                Password
              </label>
              {mode === "login" && (
                <button type="button" onClick={() => { setMode("reset"); setErrors({}); setSuccess(null); }} className="text-[13px] text-ink-2 hover:text-ink">
                  Forgot password?
                </button>
              )}
            </div>
            <input
              id={passId}
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(errors.password) || undefined}
              aria-describedby={errors.password ? `${passId}-err` : undefined}
              className="field h-12"
            />
            {errors.password && (
              <p id={`${passId}-err`} className="mt-1.5 text-[13px] text-danger">
                {errors.password}
              </p>
            )}
          </div>
        )}

        {errors.form && (
          <p role="alert" className="flex items-start gap-2 text-[14px] text-danger">
            <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
            {errors.form}
          </p>
        )}
        {success && (
          <p role="status" className="flex items-start gap-2 text-[14px] text-accent">
            <Check size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
            {success}
          </p>
        )}

        <Button type="submit" size="lg" loading={busy} className="w-full">
          {mode === "login" ? "Sign in" : mode === "signup" ? "Create account" : "Send reset link"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[14px] text-ink-2">
        {mode === "login" ? (
          <>
            New to MediaVault?{" "}
            <Link href="/signup" className="text-ink underline underline-offset-4">
              Create an account
            </Link>
          </>
        ) : mode === "signup" ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="text-ink underline underline-offset-4">
              Sign in
            </Link>
          </>
        ) : (
          <button type="button" onClick={() => { setMode("login"); setSuccess(null); }} className="text-ink underline underline-offset-4">
            Back to sign in
          </button>
        )}
      </p>
    </div>
  );
}
