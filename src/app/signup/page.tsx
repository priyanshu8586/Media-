import type { Metadata } from "next";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = {
  title: "Create account",
  robots: { index: false },
  alternates: { canonical: "/signup" },
};

export default function SignupPage() {
  return (
    <AuthShell>
      <AuthForm initialMode="signup" />
    </AuthShell>
  );
}
