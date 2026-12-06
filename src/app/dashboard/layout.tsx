import { LogOut } from "lucide-react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DashboardNav } from "@/components/dashboard/dashboard-nav";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Button, LinkButton } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";
import { getCurrentUser } from "@/lib/supabase/server";
import type { ThemePreference } from "@/lib/types";

export const metadata: Metadata = { title: { default: "Dashboard", template: "%s · MediaVault" }, robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await getCurrentUser();

  if (!supabase) {
    return (
      <main id="main" className="grid min-h-screen place-items-center px-4">
        <div className="max-w-md rounded-panel border border-line/10 bg-surface p-6">
          <h1 className="text-[22px] font-medium">Accounts aren&apos;t set up</h1>
          <p className="mt-2 text-[14px] text-ink-2">
            This deployment has no Supabase credentials, so sign-in and history are unavailable. Analyzing links still works.
          </p>
          <LinkButton href="/" className="mt-5">Back to MediaVault</LinkButton>
        </div>
      </main>
    );
  }
  if (!user) redirect("/login?next=/dashboard");

  const { data: profile } = await supabase.from("profiles").select("theme").eq("id", user.id).maybeSingle();
  const theme = (profile?.theme as ThemePreference | undefined) ?? undefined;

  return (
    <ThemeProvider accountPreference={theme}>
      <div className="min-h-screen">
        <header className="border-b border-line/10">
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
            <Logo href="/" />
            <div className="flex items-center gap-2">
              <span className="hidden max-w-[220px] truncate text-[13px] text-ink-3 sm:block" title={user.email ?? undefined}>
                {user.email}
              </span>
              <ThemeToggle />
              <form action="/auth/signout" method="post">
                <Button type="submit" variant="ghost" icon={<LogOut size={16} strokeWidth={1.5} aria-hidden />}>
                  Sign out
                </Button>
              </form>
            </div>
          </div>
        </header>
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[200px_1fr] lg:gap-10">
          <aside>
            <DashboardNav />
          </aside>
          <main id="main" className="min-w-0">
            {children}
          </main>
        </div>
      </div>
    </ThemeProvider>
  );
}
