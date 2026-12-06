import Link from "next/link";
import { Logo } from "./ui/logo";

export function SiteFooter() {
  return (
    <footer className="border-t border-line/10">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-[1.2fr_1fr]">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-[14px] leading-[22px] text-ink-2">
            MediaVault only works with what each platform&apos;s official APIs allow. It is not affiliated with YouTube,
            Instagram, Facebook or Pinterest.
          </p>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-8 text-[14px] sm:grid-cols-3">
          <div>
            <p className="text-ink">Product</p>
            <ul className="mt-3 space-y-2 text-ink-2">
              <li><Link className="hover:text-ink" href="/#features">Features</Link></li>
              <li><Link className="hover:text-ink" href="/#how-it-works">How it works</Link></li>
              <li><Link className="hover:text-ink" href="/#faq">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-ink">Account</p>
            <ul className="mt-3 space-y-2 text-ink-2">
              <li><Link className="hover:text-ink" href="/login">Sign in</Link></li>
              <li><Link className="hover:text-ink" href="/signup">Create account</Link></li>
              <li><Link className="hover:text-ink" href="/dashboard">Dashboard</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-ink">Legal</p>
            <ul className="mt-3 space-y-2 text-ink-2">
              <li><Link className="hover:text-ink" href="/privacy">Privacy Policy</Link></li>
              <li><Link className="hover:text-ink" href="/terms">Terms</Link></li>
              <li><Link className="hover:text-ink" href="/contact">Contact</Link></li>
            </ul>
          </div>
        </nav>
      </div>
      <div className="border-t border-line/10 py-5">
        <p className="mx-auto max-w-6xl px-4 text-[13px] text-ink-3 sm:px-6">
          © {new Date().getFullYear()} MediaVault. Platform names belong to their respective owners.
        </p>
      </div>
    </footer>
  );
}
