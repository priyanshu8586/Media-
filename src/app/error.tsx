"use client";

import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="grid min-h-screen place-items-center px-4 text-center">
      <div role="alert">
        <h1 className="text-[28px] font-medium tracking-[-0.02em]">Something went wrong</h1>
        <p className="mt-2 text-[15px] text-ink-2">The page failed to load. This is on our side, not yours.</p>
        <Button onClick={reset} className="mt-6">Try again</Button>
      </div>
    </main>
  );
}
