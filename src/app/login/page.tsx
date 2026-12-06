import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Sign in",
  robots: { index: false },
  alternates: { canonical: "/login" },
};

export default function LoginPage({ searchParams }: { searchParams: { next?: string; error?: string } }) {
  const notice = searchParams.error === "link" ? "That confirmation link is invalid or has expired. Try signing in, or request a new one." : undefined;
  return (
    <AuthShell>
      <AuthForm initialMode="login" next={searchParams.next} notice={notice} />
    </AuthShell>
  );
}
