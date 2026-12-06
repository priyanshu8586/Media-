import { History } from "lucide-react";
import Link from "next/link";
import { ActivityList } from "@/components/dashboard/activity-list";
import { ClearHistoryButton } from "@/components/dashboard/history-controls";
import { LinkButton } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/supabase/server";
import { PLATFORM_LABEL, type HistoryRow, type PlatformId } from "@/lib/types";

export const metadata = { title: "History" };

const PLATFORMS = Object.keys(PLATFORM_LABEL) as PlatformId[];

export default async function HistoryPage({ searchParams }: { searchParams: { platform?: string; action?: string } }) {
  const { supabase, user } = await getCurrentUser();
  if (!supabase || !user) return null;

  const platform = PLATFORMS.includes(searchParams.platform as PlatformId) ? (searchParams.platform as PlatformId) : null;
  const action = searchParams.action === "downloaded" || searchParams.action === "analyzed" ? searchParams.action : null;

  let query = supabase.from("media_history").select("*").order("created_at", { ascending: false }).limit(100);
  if (platform) query = query.eq("platform", platform);
  if (action) query = query.eq("action", action);
  const { data, error } = await query;
  const rows = (data ?? []) as HistoryRow[];
  const filtered = Boolean(platform || action);

  const link = (p: string | null, a: string | null) => {
    const qs = new URLSearchParams();
    if (p) qs.set("platform", p);
    if (a) qs.set("action", a);
    const s = qs.toString();
    return `/dashboard/history${s ? `?${s}` : ""}`;
  };

  const chip = (active: boolean) =>
    `flex h-9 items-center rounded-control border px-3 text-[13px] transition-colors duration-150 ease-vault ${
      active ? "border-primary bg-primary/10 text-ink" : "border-line/15 text-ink-2 hover:border-line/30 hover:text-ink"
    }`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.02em]">History</h1>
          <p className="mt-1 text-[14px] text-ink-2">Saved details for the latest 100 items. Only you can see this.</p>
        </div>
        <ClearHistoryButton disabled={rows.length === 0 && !filtered} />
      </div>

      <div className="flex flex-wrap gap-2" aria-label="Filters">
        <Link href={link(null, action)} className={chip(!platform)} aria-current={!platform ? "true" : undefined}>All platforms</Link>
        {PLATFORMS.map((p) => (
          <Link key={p} href={link(p, action)} className={chip(platform === p)} aria-current={platform === p ? "true" : undefined}>
            {PLATFORM_LABEL[p]}
          </Link>
        ))}
        <span className="mx-1 hidden w-px bg-line/15 sm:block" aria-hidden />
        <Link href={link(platform, null)} className={chip(!action)} aria-current={!action ? "true" : undefined}>Any action</Link>
        <Link href={link(platform, "analyzed")} className={chip(action === "analyzed")} aria-current={action === "analyzed" ? "true" : undefined}>Analyzed</Link>
        <Link href={link(platform, "downloaded")} className={chip(action === "downloaded")} aria-current={action === "downloaded" ? "true" : undefined}>Downloaded</Link>
      </div>

      {error ? (
        <p role="alert" className="rounded-card border border-line/15 bg-surface p-4 text-[14px] text-danger">
          Couldn&apos;t load your history. Refresh to try again.
        </p>
      ) : rows.length > 0 ? (
        <ActivityList rows={rows} withDelete />
      ) : (
        <div className="rounded-panel border border-dashed border-line/20 p-10 text-center">
          <History size={22} strokeWidth={1.5} className="mx-auto text-ink-3" aria-hidden />
          <p className="mt-3 text-[15px] text-ink">{filtered ? "No matches for these filters" : "No history yet"}</p>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-ink-2">
            {filtered ? "Try a different platform or action." : "Links you analyze or download while signed in will be listed here."}
          </p>
          <LinkButton href={filtered ? "/dashboard/history" : "/"} variant="secondary" className="mt-5">
            {filtered ? "Clear filters" : "Analyze a link"}
          </LinkButton>
        </div>
      )}
    </div>
  );
}
