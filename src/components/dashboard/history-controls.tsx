"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

async function deleteHistory(id?: string): Promise<string | null> {
  try {
    const res = await fetch(id ? `/api/history?id=${encodeURIComponent(id)}` : "/api/history", { method: "DELETE" });
    const data = await res.json().catch(() => null);
    return res.ok && data?.ok ? null : (data?.error?.message ?? "Couldn't update your history.");
  } catch {
    return "Couldn't reach MediaVault. Try again.";
  }
}

export function HistoryRowDelete({ id, title }: { id: string; title: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      aria-label={`Remove ${title} from history`}
      onClick={async () => {
        setBusy(true);
        const err = await deleteHistory(id);
        setBusy(false);
        if (err) window.alert(err);
        else router.refresh();
      }}
      className="grid h-10 w-10 place-items-center rounded-control text-ink-3 transition-colors hover:bg-danger/10 hover:text-danger disabled:opacity-50"
    >
      <Trash2 size={16} strokeWidth={1.5} aria-hidden />
    </button>
  );
}

export function ClearHistoryButton({ disabled }: { disabled?: boolean }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!confirming) {
    return (
      <Button variant="danger" disabled={disabled} onClick={() => setConfirming(true)} icon={<Trash2 size={16} strokeWidth={1.5} aria-hidden />}>
        Clear history
      </Button>
    );
  }
  return (
    <div role="alertdialog" aria-label="Confirm clearing history" className="flex flex-wrap items-center gap-2">
      <span className="text-[14px] text-ink">Delete all history? This can&apos;t be undone.</span>
      <Button
        variant="danger"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          const err = await deleteHistory();
          setBusy(false);
          if (err) setError(err);
          else {
            setConfirming(false);
            router.refresh();
          }
        }}
      >
        Yes, clear it
      </Button>
      <Button variant="ghost" onClick={() => { setConfirming(false); setError(null); }}>
        Cancel
      </Button>
      {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
    </div>
  );
}
