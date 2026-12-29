import { AppShell } from "@/components/AppShell";
import { PreferencesProvider } from "@/components/PreferencesProvider";
import { getPreferences } from "@/lib/getPreferences";
import { requireSession } from "@/lib/session";

export default async function DashboardLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  await requireSession();
  const preferences = await getPreferences();
  return (
    <PreferencesProvider initial={preferences}>
      <AppShell>{children}</AppShell>
    </PreferencesProvider>
  );
}
