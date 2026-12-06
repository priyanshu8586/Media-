"use client";

import { AlertTriangle, ArrowDownToLine, Check, ExternalLink, Film, Image as ImageIcon, Info, UserRound } from "lucide-react";
import { useId, useState } from "react";
import { Button, LinkButton } from "@/components/ui/button";
import { formatDuration } from "@/components/ui/format";
import { PlatformMark } from "@/components/ui/platform-mark";
import { PLATFORM_LABEL, type MediaFormat, type MediaResult } from "@/lib/types";

function fileNameFrom(header: string | null, fallback: string): string {
  if (!header) return fallback;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try {
      return decodeURIComponent(star[1]);
    } catch {
      /* fall through */
    }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1] : fallback;
}

type DownloadState = { status: "idle" } | { status: "busy"; id: string } | { status: "done"; id: string } | { status: "error"; message: string };

export function ResultCard({ media }: { media: MediaResult }) {
  const [ack, setAck] = useState(false);
  const [dl, setDl] = useState<DownloadState>({ status: "idle" });
  const ackId = useId();
  const duration = formatDuration(media.durationSeconds);
  const platformName = PLATFORM_LABEL[media.platform];

  async function download(f: MediaFormat) {
    setDl({ status: "busy", id: f.id });
    try {
      const res = await fetch(`${f.downloadUrl}&ack=1`);
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setDl({ status: "error", message: data?.error?.message ?? "The download failed. Please try again." });
        return;
      }
      const blob = await res.blob();
      const name = fileNameFrom(res.headers.get("content-disposition"), `mediavault-${f.id}`);
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
      setDl({ status: "done", id: f.id });
    } catch {
      setDl({ status: "error", message: "The connection dropped during the download. Please try again." });
    }
  }

  return (
    <article className="overflow-hidden rounded-panel border border-line/10 bg-surface" aria-label="Analysis result">
      <div className="grid gap-5 p-4 sm:grid-cols-[minmax(0,260px)_1fr] sm:p-5">
        <div className="aspect-video w-full overflow-hidden rounded-card bg-raised">
          {media.thumbnailUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={media.thumbnailUrl}
              alt={`Thumbnail for ${media.title}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="grid h-full w-full place-items-center text-ink-3">
              <div className="flex flex-col items-center gap-2 text-[13px]">
                <Film size={24} strokeWidth={1.5} aria-hidden />
                No thumbnail provided
              </div>
            </div>
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[13px] text-ink-2">
            <PlatformMark platform={media.platform} size={24} />
            {platformName}
          </div>
          <h2 className="mt-2 break-words text-[20px] font-medium leading-[28px] text-ink">{media.title}</h2>
          {media.titleDerived && (
            <p className="mt-1 text-[12px] text-ink-3">{platformName} didn&apos;t provide a title, so this one is composed from the post details.</p>
          )}
          <dl className="mt-4 space-y-2 text-[14px]">
            <div className="leader">
              <dt className="text-ink-2">Creator</dt>
              <dd className="flex items-center gap-1.5 text-ink">
                <UserRound size={14} strokeWidth={1.5} className="text-ink-3" aria-hidden />
                {media.creator ?? "Not provided"}
              </dd>
            </div>
            <div className="leader">
              <dt className="text-ink-2">Duration</dt>
              <dd className="tabular font-mono text-ink">{duration ?? "Not provided"}</dd>
            </div>
            <div className="leader">
              <dt className="text-ink-2">Download status</dt>
              <dd className={media.downloadStatus === "available" ? "text-accent" : "text-warn"}>
                {media.downloadStatus === "available" ? "Available from the official API" : "Link to original only"}
              </dd>
            </div>
          </dl>
          <div className="mt-4">
            <LinkButton href={media.sourceUrl} external variant="secondary" icon={<ExternalLink size={16} strokeWidth={1.5} aria-hidden />}>
              Open on {platformName}
            </LinkButton>
          </div>
        </div>
      </div>

      <div className="border-t border-line/10 bg-bg/40 p-4 sm:p-5">
        <p className="flex items-start gap-2 text-[14px] text-ink-2">
          {media.downloadStatus === "available" ? (
            <Info size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-ink-3" aria-hidden />
          ) : (
            <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          )}
          {media.downloadNote}
        </p>

        {media.downloadStatus === "available" && media.formats.length > 0 && (
          <div className="mt-4">
            <div className="flex items-start gap-3">
              <input
                id={ackId}
                type="checkbox"
                checked={ack}
                onChange={(e) => setAck(e.target.checked)}
                className="mt-1 h-4 w-4 shrink-0 accent-[rgb(var(--primary-strong))]"
              />
              <label htmlFor={ackId} className="text-[14px] text-ink">
                I own this media or have permission to download it.
              </label>
            </div>

            <ul className="mt-4 divide-y divide-line/10 rounded-card border border-line/10 bg-surface">
              {media.formats.map((f) => {
                const busy = dl.status === "busy" && dl.id === f.id;
                const done = dl.status === "done" && dl.id === f.id;
                const Icon = f.kind === "image" ? ImageIcon : Film;
                return (
                  <li key={f.id} className="flex items-center justify-between gap-3 p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <Icon size={18} strokeWidth={1.5} className="shrink-0 text-ink-3" aria-hidden />
                      <div className="min-w-0">
                        <p className="tabular truncate font-mono text-[14px] text-ink">{f.label}</p>
                        <p className="text-[12px] text-ink-3">{f.mimeType.replace("image/", "").replace("video/", "").toUpperCase()}</p>
                      </div>
                    </div>
                    <Button
                      variant={done ? "secondary" : "primary"}
                      disabled={!ack || (dl.status === "busy" && !busy)}
                      loading={busy}
                      onClick={() => download(f)}
                      icon={done ? <Check size={16} strokeWidth={1.5} aria-hidden /> : !busy ? <ArrowDownToLine size={16} strokeWidth={1.5} aria-hidden /> : undefined}
                      aria-label={`Download ${f.label}`}
                    >
                      {done ? "Saved" : "Download"}
                    </Button>
                  </li>
                );
              })}
            </ul>
            {!ack && <p className="mt-2 text-[12px] text-ink-3">Tick the box above to enable downloads.</p>}
            {dl.status === "error" && (
              <p role="alert" className="mt-3 flex items-start gap-2 text-[14px] text-danger">
                <AlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 shrink-0" aria-hidden />
                {dl.message}
              </p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
