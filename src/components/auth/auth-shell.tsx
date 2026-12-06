import { SiteHeader } from "@/components/site-header";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="grid min-h-[calc(100vh-64px)] place-items-center px-4 py-12">
        {children}
      </main>
    </>
  );
}
