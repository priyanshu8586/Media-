"use client";

import { AlertTriangle, Check, Monitor, Moon, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { Button } from "@/components/ui/button";
import { getBrowserClient } from "@/lib/supabase/browser";
import type { ThemePreference } from "@/lib/types";

interface Props {
  email: string;
  initial: { display_name: string; theme: ThemePreference; save_history: boolean };
}

type Msg = { kind: "ok" | "error"; text: string } | null;

async function saveSettings(body: Record<string, unknown>): Promise<string | null> {
  try {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    return res.ok && data?.ok ? null : (data?.error?.message ?? "Couldn't save your settings.");
  } catch {
    return "Couldn't reach MediaVault. Try again.";
  }
}

function Status({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return (
    <p role={msg.kind === "error" ? "alert" : "status"} className={`flex items-center gap-2 text-[13px] ${msg.kind === "error" ? "text-danger" : "text-accent"}`}>
      {msg.kind === "error" ? <AlertTriangle size={14} strokeWidth={1.5} aria-hidden /> : <Check size={14} strokeWidth={1.5} aria-hidden />}
      {msg.text}
    </p>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-t border-line/10 py-8 md:grid-cols-[240px_1fr] md:gap-10">
      <div>
        <h2 className="text-[16px] font-medium">{title}</h2>
        <p className="mt-1 text-[13px] leading-[20px] text-ink-2">{description}</p>
      </div>
      <div className="space-y-4">{children}</div>
    </section>
  );
}

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "dark", label: "Dark", icon: Moon },
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
];

export function SettingsForm({ email, initial }: Props) {
  const router = useRouter();
  const { preference, setPreference } = useTheme();
  const nameId = useId();
  const passId = useId();
  const delId = useId();

  const [name, setName] = useState(initial.display_name);
  const [nameMsg, setNameMsg] = useState<Msg>(null);
  const [nameBusy, setNameBusy] = useState(false);

  const [themeMsg, setThemeMsg] = useState<Msg>(null);

  const [saveHistory, setSaveHistory] = useState(initial.save_history);
  const [historyMsg, setHistoryMsg] = useState<Msg>(null);

  const [newPass, setNewPass] = useState("");
  const [passMsg, setPassMsg] = useState<Msg>(null);
  const [passBusy, setPassBusy] = useState(false);

  const [confirmText, setConfirmText] = useState("");
  const [delMsg, setDelMsg] = useState<Msg>(null);
  const [delBusy, setDelBusy] = useState(false);

  async function saveName() {
    setNameBusy(true);
    const err = await saveSettings({ display_name: name });
    setNameBusy(false);
    setNameMsg(err ? { kind: "error", text: err } : { kind: "ok", text: "Saved." });
    if (!err) router.refresh();
  }

  async function chooseTheme(t: ThemePreference) {
    setPreference(t);
    const err = await saveSettings({ theme: t });
    setThemeMsg(err ? { kind: "error", text: `Applied here, but couldn't save to your account. ${err}` } : { kind: "ok", text: "Saved to your account." });
  }

  async function toggleHistory(next: boolean) {
    setSaveHistory(next);
    const err = await saveSettings({ save_history: next });
    if (err) {
      setSaveHistory(!next);
      setHistoryMsg({ kind: "error", text: err });
    } else {
      setHistoryMsg({ kind: "ok", text: next ? "New activity will be saved." : "New activity won't be saved. Existing history is kept until you clear it." });
    }
  }

  async function changePassword() {
    if (newPass.length < 8) return setPassMsg({ kind: "error", text: "Use at least 8 characters." });
    if (newPass.length > 128) return setPassMsg({ kind: "error", text: "Use 128 characters or fewer." });
    const supabase = getBrowserClient();
    if (!supabase) return setPassMsg({ kind: "error", text: "Accounts aren't configured." });
    setPassBusy(true);
    const { error } = await supabase.auth.updateUser({ password: newPass });
    setPassBusy(false);
    if (error) setPassMsg({ kind: "error", text: error.message });
    else {
      setNewPass("");
      setPassMsg({ kind: "ok", text: "Password updated." });
    }
  }

  async function deleteAccount() {
    setDelBusy(true);
    try {
      const res = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirm: confirmText }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setDelMsg({ kind: "error", text: data?.error?.message ?? "Couldn't delete your account." });
        return;
      }
      window.location.assign("/");
    } catch {
      setDelMsg({ kind: "error", text: "Couldn't reach MediaVault. Try again." });
    } finally {
      setDelBusy(false);
    }
  }

  return (
    <div>
      <Section title="Profile" description="How you appear in your dashboard.">
        <div>
          <label htmlFor={nameId} className="mb-1.5 block text-[14px]">Display name</label>
          <input id={nameId} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={email.split("@")[0]} className="field h-11 max-w-sm" />
          <p className="mt-1.5 text-[13px] text-ink-3">Signed in as {email}</p>
        </div>
        <div className="flex items-center gap-4">
          <Button onClick={saveName} loading={nameBusy}>Save name</Button>
          <Status msg={nameMsg} />
        </div>
      </Section>

      <Section title="Theme" description="Applies everywhere you sign in.">
        <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-control border border-line/15 bg-surface p-1">
          {THEMES.map(({ value, label, icon: Icon }) => {
            const active = preference === value;
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => chooseTheme(value)}
                className={`flex h-9 items-center gap-2 rounded-[8px] px-3.5 text-[14px] transition-colors duration-150 ease-vault ${active ? "bg-raised text-ink" : "text-ink-2 hover:text-ink"}`}
              >
                <Icon size={15} strokeWidth={1.5} aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
        <Status msg={themeMsg} />
      </Section>

      <Section title="Privacy" description="Control what MediaVault remembers about your activity.">
        <div className="flex items-start gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={saveHistory}
            aria-labelledby="history-label"
            onClick={() => toggleHistory(!saveHistory)}
            className={`relative mt-0.5 h-6 w-11 shrink-0 rounded-full border border-line/15 transition-colors duration-150 ease-vault ${saveHistory ? "bg-primary-strong" : "bg-raised"}`}
          >
            <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform duration-150 ease-vault ${saveHistory ? "translate-x-[22px]" : "translate-x-0.5"}`} />
          </button>
          <div>
            <p id="history-label" className="text-[14px]">Save history</p>
            <p className="text-[13px] text-ink-2">Keep the title, creator, thumbnail and link of items you analyze or download.</p>
          </div>
        </div>
        <Status msg={historyMsg} />
      </Section>

      <Section title="Password" description="Choose a new password for signing in.">
        <div>
          <label htmlFor={passId} className="mb-1.5 block text-[14px]">New password</label>
          <input id={passId} type="password" autoComplete="new-password" value={newPass} onChange={(e) => setNewPass(e.target.value)} className="field h-11 max-w-sm" />
        </div>
        <div className="flex items-center gap-4">
          <Button onClick={changePassword} loading={passBusy} variant="secondary">Update password</Button>
          <Status msg={passMsg} />
        </div>
      </Section>

      <Section title="Delete account" description="Permanently removes your account, settings and history.">
        <div>
          <label htmlFor={delId} className="mb-1.5 block text-[14px]">Type DELETE to confirm</label>
          <input id={delId} value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" className="field h-11 max-w-sm" />
        </div>
        <div className="flex items-center gap-4">
          <Button variant="danger" disabled={confirmText !== "DELETE"} loading={delBusy} onClick={deleteAccount}>Delete my account</Button>
          <Status msg={delMsg} />
        </div>
      </Section>
    </div>
  );
}
