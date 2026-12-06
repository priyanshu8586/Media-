import { SettingsForm } from "@/components/dashboard/settings-form";
import { getCurrentUser } from "@/lib/supabase/server";
import type { ThemePreference } from "@/lib/types";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, user } = await getCurrentUser();
  if (!supabase || !user) return null;

  const { data } = await supabase.from("profiles").select("display_name, theme, save_history").eq("id", user.id).maybeSingle();

  return (
    <div>
      <h1 className="text-[28px] font-medium leading-[34px] tracking-[-0.02em]">Settings</h1>
      <p className="mb-8 mt-1 text-[14px] text-ink-2">Profile, theme, privacy and account.</p>
      <SettingsForm
        email={user.email ?? ""}
        initial={{
          display_name: data?.display_name ?? "",
          theme: (data?.theme as ThemePreference) ?? "system",
          save_history: data?.save_history ?? true,
        }}
      />
    </div>
  );
}
