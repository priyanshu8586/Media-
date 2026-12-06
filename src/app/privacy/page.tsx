import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What MediaVault collects, why, and how you can delete it.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="December 2026">
      <p>
        MediaVault collects as little as it can. You can analyze links without an account. This page lists exactly what is
        stored when you do, and when you don&apos;t.
      </p>

      <h2>Using MediaVault without an account</h2>
      <ul>
        <li>The link you paste is sent to our server and then to the relevant platform&apos;s official API to fetch its details.</li>
        <li>Links, titles and results are <strong>not</strong> written to server logs. Logs record only the platform, the outcome, an error code and how long the request took.</li>
        <li>To enforce rate limits we keep a salted, one-way hash of your IP address together with a request counter. We don&apos;t store the address itself, and counters are deleted automatically.</li>
        <li>Your theme choice is stored in your browser (local storage) and never sent to us unless you sign in and save it.</li>
      </ul>

      <h2>If you create an account</h2>
      <ul>
        <li>We store your email address and a password hash, managed by Supabase Auth, plus the session cookies needed to keep you signed in.</li>
        <li>If &ldquo;Save history&rdquo; is on, we store for each item you analyze or download: the platform, link, title, creator, duration, thumbnail address, the format you picked and the time. Only you can read it.</li>
        <li>We store your settings: display name (optional), theme and the history switch.</li>
        <li>You can turn history off, delete individual items, clear everything, or delete your account (which removes all of the above) from the dashboard.</li>
      </ul>

      <h2>If you contact us</h2>
      <p>
        The contact form stores your name, email and message so we can reply. We don&apos;t add you to mailing lists.
      </p>

      <h2>Third parties</h2>
      <p>
        To look up a link, your request is passed to the matching platform (Google/YouTube, Meta, or Pinterest) through their
        official APIs. Those companies have their own privacy policies. Account data and history are hosted with Supabase. If you
        download a file, it is streamed from the platform&apos;s servers through ours.
      </p>

      <h2>Cookies</h2>
      <p>
        MediaVault uses only the cookies that sign-in requires. There are no advertising or analytics cookies.
      </p>

      <h2>Your choices</h2>
      <p>
        You can see, delete or export-by-copy your history from the dashboard at any time. For anything else, including a
        data request, use the <Link href="/contact">contact form</Link>.
      </p>
    </LegalPage>
  );
}
