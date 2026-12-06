import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Contact",
  description: "Questions, takedown requests or feedback for the MediaVault team.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[1fr_1.2fr] lg:gap-16">
        <div>
          <h1 className="text-[36px] font-medium leading-[42px] tracking-[-0.02em]">Contact</h1>
          <p className="mt-4 max-w-sm text-[15px] leading-[25px] text-ink-2">
            Questions, bug reports, privacy requests, or a takedown request from a rights holder: send it here and include the
            link involved, if any.
          </p>
          <p className="mt-6 max-w-sm text-[13px] leading-[21px] text-ink-3">
            Your message is stored so we can reply, and isn&apos;t shared. See the Privacy Policy for details.
          </p>
        </div>
        <ContactForm />
      </main>
      <SiteFooter />
    </>
  );
}
