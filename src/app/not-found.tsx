import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { LinkButton } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto grid min-h-[60vh] max-w-xl place-items-center px-4 py-20 text-center">
        <div>
          <p className="font-mono text-[13px] text-ink-3">404</p>
          <h1 className="mt-3 text-[32px] font-medium leading-[38px] tracking-[-0.02em]">That page isn&apos;t in the vault</h1>
          <p className="mt-3 text-[15px] text-ink-2">The link may be old or mistyped.</p>
          <LinkButton href="/" className="mt-6">Back to MediaVault</LinkButton>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
