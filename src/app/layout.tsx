import type { Metadata, Viewport } from "next";
import { MotionProvider } from "@/components/motion-provider";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { serverEnv } from "@/lib/env";
import "./globals.css";

// The per-request CSP nonce (see middleware.ts) only reaches Next's own scripts on dynamically rendered pages.
export const dynamic = "force-dynamic";

const description =
  "Paste a YouTube, Instagram, Facebook or Pinterest link and see what the platform's official API allows: details, formats and an honest download status.";

export const metadata: Metadata = {
  metadataBase: new URL(serverEnv.siteUrl),
  title: { default: "MediaVault: download your media, simply", template: "%s · MediaVault" },
  description,
  applicationName: "MediaVault",
  openGraph: {
    type: "website",
    siteName: "MediaVault",
    title: "MediaVault: download your media, simply",
    description,
    url: "/",
  },
  twitter: { card: "summary", title: "MediaVault: download your media, simply", description },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0B0F19" },
    { media: "(prefers-color-scheme: light)", color: "#F6F7FB" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* Blocking, same-origin script: sets the theme before first paint to avoid a flash. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-primary-strong focus:px-4 focus:py-2 focus:text-on-primary"
        >
          Skip to content
        </a>
        <ThemeProvider>
          <MotionProvider>{children}</MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
