import { ArrowDownToLine, ExternalLink, Film, Search } from "lucide-react";
import { formatDate, formatDuration, formatRelative } from "@/components/ui/format";
import { PlatformMark } from "@/components/ui/platform-mark";
import { PLATFORM_LABEL, type HistoryRow } from "@/lib/types";
import { HistoryRowDelete } from "./history-controls";

export function ActivityList({ rows, withDelete = false }: { rows: HistoryRow[]; withDelete?: boolean }) {
  return (
    <ul className="divide-y divide-line/10 overflow-hidden rounded-panel border border-line/10 bg-surface">
      {rows.map((r) => {
        const duration = formatDuration(r.duration_seconds);
        const downloaded = r.action === "downloaded";
        return (
          <li key={r.id} className="flex gap-4 p-4">
            <div className="hidden h-[54px] w-24 shrink-0 overflow-hidden rounded-[8px] bg-raised sm:block">
              {r.thumbnail_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={r.thumbnail_url} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full w-full place-items-center text-ink-3">
                  <Film size={18} strokeWidth={1.5} aria-hidden />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <PlatformMark platform={r.platform} size={22} />
                <p className="truncate text-[15px] text-ink">{r.title}</p>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-3">
                <span>{PLATFORM_LABEL[r.platform]}</span>
                {r.creator && <span>· {r.creator}</span>}
                {duration && <span className="tabular font-mono">· {duration}</span>}
              </p>
              <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
                <span className={`flex items-center gap-1.5 ${downloaded ? "text-accent" : "text-ink-2"}`}>
                  {downloaded ? <ArrowDownToLine size={14} strokeWidth={1.5} aria-hidden /> : <Search size={14} strokeWidth={1.5} aria-hidden />}
                  {downloaded ? `Downloaded${r.format_label ? ` · ${r.format_label}` : ""}` : "Analyzed"}
                </span>
                <time dateTime={r.created_at} title={formatDate(r.created_at)} className="text-ink-3">
                  {formatRelative(r.created_at)}
                </time>
              </p>
            </div>
            <div className="flex shrink-0 items-start gap-1">
              <a
                href={r.source_url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Open ${r.title} on ${PLATFORM_LABEL[r.platform]}`}
                className="grid h-10 w-10 place-items-center rounded-control text-ink-3 transition-colors hover:bg-line/10 hover:text-ink"
              >
                <ExternalLink size={16} strokeWidth={1.5} aria-hidden />
              </a>
              {withDelete && <HistoryRowDelete id={r.id} title={r.title} />}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
