import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The rules for using MediaVault.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use" updated="December 2026">
      <p>By using MediaVault you agree to these terms. If you don&apos;t agree, please don&apos;t use the service.</p>

      <h2>What MediaVault does</h2>
      <p>
        MediaVault looks up public media links through the official APIs of YouTube, Instagram, Facebook and Pinterest and
        shows what those platforms make available. Where a platform provides no authorized download method, MediaVault gives
        you the details and a link to the original instead.
      </p>

      <h2>Your responsibilities</h2>
      <ul>
        <li>Only download content that you own, that you have permission to download, or that a platform makes available for download through its official tools.</li>
        <li>Follow the terms of the platform the content comes from and the copyright and privacy laws that apply to you.</li>
        <li>Don&apos;t use MediaVault to access private, restricted or paid content, to bypass any login, DRM or technical protection, or to collect other people&apos;s data.</li>
        <li>Don&apos;t attempt to overload, probe or break the service, or to work around its rate limits.</li>
      </ul>

      <h2>Your content, your risk</h2>
      <p>
        MediaVault doesn&apos;t host the media you look up. You are responsible for what you download and how you use it. We
        may block requests that look abusive or that target content a platform or rights holder has asked us not to serve.
      </p>

      <h2>Third-party platforms</h2>
      <p>
        MediaVault is not affiliated with, endorsed by or sponsored by YouTube, Instagram, Facebook, Pinterest or their owners.
        Features depend on those platforms&apos; APIs and may change or stop working when they do.
      </p>

      <h2>Accounts</h2>
      <p>
        Keep your password private. You can delete your account at any time from the dashboard settings. We may suspend
        accounts that break these terms.
      </p>

      <h2>No warranty and limits of liability</h2>
      <p>
        The service is provided &ldquo;as is&rdquo;, without promises that it will be uninterrupted or error-free, or that
        any particular platform or link will work. To the extent the law allows, we aren&apos;t liable for indirect or
        consequential losses arising from use of the service.
      </p>

      <h2>Changes and contact</h2>
      <p>
        We may update these terms; the date above shows the latest version. Questions? Use the <Link href="/contact">contact form</Link>.
        Our <Link href="/privacy">Privacy Policy</Link> explains how data is handled.
      </p>
    </LegalPage>
  );
}
