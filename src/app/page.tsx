import { Analyzer } from "@/components/home/analyzer";
import { CapabilityLedger } from "@/components/home/capability-ledger";
import { Faq, Features, HowItWorks } from "@/components/home/sections";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { serverEnv } from "@/lib/env";

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "MediaVault",
    url: serverEnv.siteUrl,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any",
    description:
      "Paste a YouTube, Instagram, Facebook or Pinterest link to see media details and any download options the platform's official API permits.",
  };

  return (
    <>
      <SiteHeader />
      <main id="main">
        <section aria-labelledby="hero-title" className="mx-auto grid max-w-6xl gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-14">
          <div>
            <p className="font-mono text-[13px] text-ink-2">For media you own or have permission to download</p>
            <h1
              id="hero-title"
              className="mt-4 max-w-[14ch] text-[44px] font-medium leading-[1.04] tracking-[-0.03em] sm:text-[64px]"
            >
              Download Your Media, Simply.
            </h1>
            <p className="mt-6 max-w-xl text-[17px] leading-[27px] text-ink-2">
              Paste a link from YouTube, Instagram, Facebook or Pinterest. MediaVault asks the platform&apos;s official API what is
              available and shows you the title, creator, duration and any files you&apos;re allowed to save.
            </p>
            <div className="mt-10">
              <Analyzer />
            </div>
          </div>
          <div className="lg:pt-[120px]">
            <CapabilityLedger />
          </div>
        </section>

        <Features />
        <HowItWorks />
        <Faq />
      </main>
      <SiteFooter />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
