"use client";

import { AlertTriangle, Check } from "lucide-react";
import { FormEvent, useId, useState } from "react";
import { Button } from "@/components/ui/button";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type FieldErrors = Partial<Record<"name" | "email" | "message", string>>;

export function ContactForm() {
  const [values, setValues] = useState({ name: "", email: "", message: "", website: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const nameId = useId();
  const emailId = useId();
  const msgId = useId();

  function set<K extends keyof typeof values>(k: K, v: string) {
    setValues((s) => ({ ...s, [k]: v }));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setFormError(null);
    const next: FieldErrors = {};
    if (!values.name.trim()) next.name = "Enter your name.";
    if (!EMAIL_RE.test(values.email.trim())) next.email = "Enter a valid email address.";
    if (values.message.trim().length < 10) next.message = "Write at least a sentence so we can help.";
    if (values.message.length > 2000) next.message = "Keep your message under 2,000 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setFormError(data?.error?.message ?? "Couldn't send your message. Please try again.");
        return;
      }
      setSent(true);
    } catch {
      setFormError("Couldn't reach MediaVault. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  if (sent) {
    return (
      <div role="status" className="rounded-panel border border-line/10 bg-surface p-6">
        <p className="flex items-center gap-2 text-ink">
          <Check size={18} strokeWidth={1.5} className="text-accent" aria-hidden />
          Message sent
        </p>
        <p className="mt-2 text-[14px] text-ink-2">Thanks. We&apos;ll reply to {values.email.trim()}.</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-panel border border-line/10 bg-surface p-6">
      <div>
        <label htmlFor={nameId} className="mb-1.5 block text-[14px] text-ink">Name</label>
        <input id={nameId} value={values.name} onChange={(e) => set("name", e.target.value)} maxLength={80} autoComplete="name" className="field h-12" aria-invalid={Boolean(errors.name) || undefined} aria-describedby={errors.name ? `${nameId}-e` : undefined} />
        {errors.name && <p id={`${nameId}-e`} className="mt-1.5 text-[13px] text-danger">{errors.name}</p>}
      </div>
      <div>
        <label htmlFor={emailId} className="mb-1.5 block text-[14px] text-ink">Email</label>
        <input id={emailId} type="email" value={values.email} onChange={(e) => set("email", e.target.value)} maxLength={160} autoComplete="email" className="field h-12" aria-invalid={Boolean(errors.email) || undefined} aria-describedby={errors.email ? `${emailId}-e` : undefined} />
        {errors.email && <p id={`${emailId}-e`} className="mt-1.5 text-[13px] text-danger">{errors.email}</p>}
      </div>
      <div>
        <label htmlFor={msgId} className="mb-1.5 block text-[14px] text-ink">Message</label>
        <textarea id={msgId} value={values.message} onChange={(e) => set("message", e.target.value)} rows={6} maxLength={2000} className="field resize-y py-3" aria-invalid={Boolean(errors.message) || undefined} aria-describedby={errors.message ? `${msgId}-e` : undefined} />
        <div className="mt-1.5 flex justify-between text-[13px]">
          <span id={`${msgId}-e`} className="text-danger">{errors.message}</span>
          <span className="tabular text-ink-3">{values.message.length}/2000</span>
        </div>
      </div>
      {/* Honeypot: hidden from people and assistive tech; bots tend to fill it. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={values.website} onChange={(e) => set("website", e.target.value)} />
        </label>
      </div>
      {formError && (
        <p role="alert" className="flex items-start gap-2 text-[14px] text-danger">
          <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
          {formError}
        </p>
      )}
      <Button type="submit" size="lg" loading={busy} className="w-full sm:w-auto">
        Send message
      </Button>
    </form>
  );
}
