import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/supabase/server";
import { ThemeToggle } from "./theme/theme-toggle";
import { LinkButton } from "./ui/button";
import { Logo } from "./ui/logo";
import { MobileNav } from "./mobile-nav";

export const NAV_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#faq", label: "FAQ" },
];

export async function SiteHeader() {
  const { user } = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-line/10 bg-bg/90 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-control px-3 py-2 text-[14px] text-ink-2 transition-colors duration-150 ease-vault hover:text-ink"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden items-center gap-2 md:flex">
            {user ? (
              <LinkButton href="/dashboard" variant="secondary" icon={<LayoutDashboard size={16} strokeWidth={1.5} aria-hidden />}>
                Dashboard
              </LinkButton>
            ) : (
              <>
                <LinkButton href="/login" variant="ghost">
                  Sign in
                </LinkButton>
                <LinkButton href="/signup" variant="secondary">
                  Create account
                </LinkButton>
              </>
            )}
          </div>
          <MobileNav signedIn={Boolean(user)} />
        </div>
      </div>
    </header>
  );
}
