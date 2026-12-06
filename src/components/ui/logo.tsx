import Link from "next/link";

/** Flat mark (a vault door with a down arrow) plus the wordmark. No gradients. */
export function LogoMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect x="2" y="2" width="28" height="28" rx="8" fill="rgb(var(--primary-strong))" />
      <path
        d="M16 8.5v10M11.5 14.5 16 19l4.5-4.5M10 23h12"
        stroke="#fff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5 text-[17px] font-medium text-ink" aria-label="MediaVault home">
      <LogoMark />
      <span>MediaVault</span>
    </Link>
  );
}
