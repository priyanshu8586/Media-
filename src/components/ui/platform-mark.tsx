import { PLATFORM_LABEL, type PlatformId } from "@/lib/types";

// Simple monograms. MediaVault is not affiliated with these platforms and does not use their logos.
const MONOGRAM: Record<PlatformId, string> = {
  youtube: "YT",
  instagram: "IG",
  facebook: "FB",
  pinterest: "PI",
};

export function PlatformMark({ platform, size = 32 }: { platform: PlatformId; size?: number }) {
  return (
    <span
      role="img"
      aria-label={PLATFORM_LABEL[platform]}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
      className="inline-grid shrink-0 place-items-center rounded-[8px] border border-line/15 bg-raised font-mono font-medium text-ink-2"
    >
      {MONOGRAM[platform]}
    </span>
  );
}
