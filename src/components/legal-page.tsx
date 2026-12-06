import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <h1 className="text-[36px] font-medium leading-[42px] tracking-[-0.02em]">{title}</h1>
        <p className="mt-2 text-[13px] text-ink-3">Last updated {updated}</p>
        <div className="mt-8 space-y-6 text-[15px] leading-[25px] text-ink-2 [&_h2]:mb-2 [&_h2]:mt-10 [&_h2]:text-[18px] [&_h2]:font-medium [&_h2]:text-ink [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_a]:text-ink [&_a]:underline [&_a]:underline-offset-4">
          {children}
        </div>
        <p className="mt-12 rounded-card border border-line/15 bg-surface p-4 text-[13px] text-ink-2">
          This page was written to describe how MediaVault actually works. It is not legal advice. The operator of a
          deployment should have it reviewed for their jurisdiction before launch.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
