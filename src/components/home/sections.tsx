import { ChevronDown, Gauge, Lock, ScrollText, ShieldCheck } from "lucide-react";
import type { ReactNode } from "react";

/* ---------------- Features ---------------- */

const FEATURES: { icon: ReactNode; title: string; body: string }[] = [
  {
    icon: <ShieldCheck size={18} strokeWidth={1.5} aria-hidden />,
    title: "Official APIs only",
    body: "Details come from the YouTube Data API, Meta's oEmbed and the Pinterest API. MediaVault never scrapes pages, uses someone else's login or goes around a platform's protections.",
  },
  {
    icon: <ScrollText size={18} strokeWidth={1.5} aria-hidden />,
    title: "Honest results",
    body: "When a platform has no authorized download route, you get the details and a link to the original. There are no decoy buttons and no made-up formats.",
  },
  {
    icon: <Lock size={18} strokeWidth={1.5} aria-hidden />,
    title: "Private by design",
    body: "Pasted links never go into server logs. If you keep an account, your history is yours: switch it off, delete single items, or clear it all.",
  },
  {
    icon: <Gauge size={18} strokeWidth={1.5} aria-hidden />,
    title: "Guarded downloads",
    body: "Files are fetched only from allow-listed platform CDNs, through short-lived signed links, with size and rate limits on every request.",
  },
];

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-20 border-t border-line/10">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <div>
          <h2 id="features-title" className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] sm:text-[40px] sm:leading-[46px]">
            Only what each platform allows.
          </h2>
          <p className="mt-4 max-w-md text-[16px] leading-[26px] text-ink-2">
            Most downloader sites promise everything. MediaVault tells you exactly what is possible for each link, and why.
          </p>
        </div>
        <ul className="divide-y divide-line/10 border-y border-line/10">
          {FEATURES.map((f) => (
            <li key={f.title} className="grid grid-cols-[32px_1fr] gap-4 py-6">
              <span className="mt-0.5 grid h-8 w-8 place-items-center rounded-[8px] border border-line/15 text-ink-2">{f.icon}</span>
              <div>
                <h3 className="text-[16px] font-medium text-ink">{f.title}</h3>
                <p className="mt-1.5 text-[15px] leading-[24px] text-ink-2">{f.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ---------------- How it works ---------------- */

const STEPS = [
  { n: "01", title: "Paste a link", body: "Copy the link to one public video, reel, post or pin and drop it in the box." },
  { n: "02", title: "We check it", body: "The link is validated and matched to a platform. Anything that isn't a supported, public link is refused with a reason." },
  { n: "03", title: "Official lookup", body: "The platform's own API is asked for the title, creator, duration, thumbnail and any files it permits." },
  { n: "04", title: "Download or open", body: "If the API returned a file, you can save it. If not, you get a link straight to the original." },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-20 border-t border-line/10 bg-surface/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 id="how-title" className="max-w-xl text-[32px] font-medium leading-[38px] tracking-[-0.02em] sm:text-[40px] sm:leading-[46px]">
          Four steps, no surprises.
        </h2>
        <ol className="mt-12 grid gap-px overflow-hidden rounded-panel border border-line/10 bg-line/10 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => (
            <li key={s.n} className="bg-bg p-6">
              <span className="tabular font-mono text-[13px] text-accent">{s.n}</span>
              <h3 className="mt-6 text-[16px] font-medium text-ink">{s.title}</h3>
              <p className="mt-2 text-[14px] leading-[22px] text-ink-2">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ---------------- FAQ ---------------- */

const FAQ: { q: string; a: string }[] = [
  {
    q: "Which platforms and links does MediaVault support?",
    a: "YouTube videos and Shorts, Instagram posts and reels, Facebook videos, reels and posts, and Pinterest pins. Each link must point to a single public item. Channels, playlists, profiles, boards and stories aren't supported.",
  },
  {
    q: "Why can't I download YouTube, Instagram or Facebook videos?",
    a: "Those platforms don't offer an API for downloading other people's content, and MediaVault doesn't work around that. You'll see the details and a link to the original. If the content is yours, each platform has its own export tools, which we point to in the result.",
  },
  {
    q: "What does MediaVault download, then?",
    a: "Only files that a platform's official API returns for a link. Right now that means image files from Pinterest pins when the server's Pinterest API access allows it. You confirm you have the right to download before every file.",
  },
  {
    q: "Can I download private content or content behind a login?",
    a: "No. MediaVault doesn't use logins, cookies or workarounds, so anything private, age-restricted or removed simply isn't reachable.",
  },
  {
    q: "Do you store the links I paste?",
    a: "Not in server logs. If you have an account and keep history on, the title, creator, thumbnail and link of items you analyze or download are saved to your account so you can find them again. You can turn this off or delete it at any time.",
  },
  {
    q: "Why does a platform say “Not connected”?",
    a: "Each platform needs API credentials set up by whoever runs the server, and some (like Meta's oEmbed) require approval from the platform first. “Not connected” means those credentials aren't configured on this deployment yet.",
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-20 border-t border-line/10">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[5fr_7fr] lg:gap-16">
        <h2 id="faq-title" className="text-[32px] font-medium leading-[38px] tracking-[-0.02em] sm:text-[40px] sm:leading-[46px]">
          Questions, answered plainly.
        </h2>
        <div className="divide-y divide-line/10 border-y border-line/10">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-1">
              <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-4 rounded-control py-3 text-[16px] text-ink">
                {item.q}
                <ChevronDown size={18} strokeWidth={1.5} className="chev shrink-0 text-ink-3 transition-transform duration-200 ease-vault" aria-hidden />
              </summary>
              <p className="pb-5 pr-8 text-[15px] leading-[24px] text-ink-2">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
