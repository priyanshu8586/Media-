import { Check, CircleDashed } from "lucide-react";
import { PlatformMark } from "@/components/ui/platform-mark";
import { platformStatus } from "@/lib/platforms";

/**
 * Shows what this particular MediaVault server can do right now. Status comes from
 * whether each integration's credentials are configured, not from a hardcoded list.
 */
export function CapabilityLedger() {
  const rows = platformStatus();
  return (
    <aside aria-labelledby="ledger-title" className="rounded-panel border border-line/10 bg-surface p-5">
      <h2 id="ledger-title" className="text-[15px] font-medium text-ink">
        What works on this server
      </h2>
      <p className="mt-1 text-[13px] text-ink-3">Read live from this deployment&apos;s configuration.</p>
      <ul className="mt-5 space-y-5">
        {rows.map((r) => (
          <li key={r.id}>
            <div className="flex items-center gap-3">
              <PlatformMark platform={r.id} size={32} />
              <div className="min-w-0 flex-1">
                <p className="text-[14px] text-ink">{r.label}</p>
                <p className="text-[12px] text-ink-3">{r.source}</p>
              </div>
              <span
                className={`flex items-center gap-1.5 text-[13px] ${r.configured ? "text-accent" : "text-ink-3"}`}
              >
                {r.configured ? (
                  <Check size={14} strokeWidth={1.5} aria-hidden />
                ) : (
                  <CircleDashed size={14} strokeWidth={1.5} aria-hidden />
                )}
                {r.configured ? "Connected" : "Not connected"}
              </span>
            </div>
            <div className="leader mt-2 pl-[44px] text-[13px]">
              <span className="text-ink-2">Downloads</span>
              <span className="text-ink">{r.download}</span>
            </div>
          </li>
        ))}
      </ul>
    </aside>
  );
}
