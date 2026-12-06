import { History } from "lucide-react";
import { ActivityList } from "@/components/dashboard/activity-list";
import { LinkButton } from "@/components/ui/button";
import { formatRelative } from "@/components/ui/format";
import { getCurrentUser } from "@/lib/supabase/server";
import type { HistoryRow } from "@/lib/types";

export const metadata = { title: "Overview" };

export default async function DashboardOverview() {
  const { supabase, user } = await getCurrentUser();
  if (!supabase || !user) return null; // layout redirects first

  const [analyzed, downloaded, recent, profile] = await Promise.all([
    supabase.from("media_history").select("id", { count: "exact", head: true }).eq("action", "analyzed"),
    supabase.from("media_history").select("id", { count: "exact", head: true }).eq("action", "downloaded"),
    supabase.from("media_history").select("*").order("created_at", { ascending: false }).limit(6),
    supabase.from("profiles").select("display_name, save_history").eq("id", user.id).maybeSingle(),
  ]);

  const rows = (recent.data ?? []) as HistoryRow[];
  const name = profile.data?.display_name || user.email?.split("@")[0] || "there";
  const saving = profile.data?.save_history !== false;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.02em]">{name}&apos;s vault</h1>
        <p className="mt-1 text-[14px] text-ink-2">Recent activity from links you analyzed and files you downloaded.</p>
      </div>

      <dl className="grid gap-px overflow-hidden rounded-panel border border-line/10 bg-line/10 sm:grid-cols-3">
        <Stat label="Links analyzed" value={String(analyzed.count ?? 0)} />
        <Stat label="Files downloaded" value={String(downloaded.count ?? 0)} />
        <Stat label="Last activity" value={rows[0] ? formatRelative(rows[0].created_at) : "None yet"} />
      </dl>

      <section aria-labelledby="recent-title">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="recent-title" className="text-[16px] font-medium">Recent activity</h2>
          {rows.length > 0 && (
            <LinkButton href="/dashboard/history" variant="ghost">View all</LinkButton>
          )}
        </div>
        {rows.length > 0 ? (
          <ActivityList rows={rows} />
        ) : (
          <div className="rounded-panel border border-dashed border-line/20 p-10 text-center">
            <History size={22} strokeWidth={1.5} className="mx-auto text-ink-3" aria-hidden />
            <p className="mt-3 text-[15px] text-ink">{saving ? "Nothing here yet" : "History is switched off"}</p>
            <p className="mx-auto mt-1 max-w-sm text-[14px] text-ink-2">
              {saving
                ? "Analyze a link while signed in and it will show up here."
                : "Turn on “Save history” in settings to keep a record of links you analyze."}
            </p>
            <LinkButton href={saving ? "/" : "/dashboard/settings"} className="mt-5">
              {saving ? "Analyze a link" : "Open settings"}
            </LinkButton>
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-surface p-5">
      <dt className="text-[13px] text-ink-2">{label}</dt>
      <dd className="tabular mt-2 text-[28px] font-medium leading-[32px] text-ink">{value}</dd>
    </div>
  );
}
