import { ErrorState, Page } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLogout } from "@/features/auth/hooks";
import { useProfile } from "@/hooks/use-profile";
import { useUser } from "@/hooks/use-user";
import { DeleteAccount } from "./components/delete-account";
import { PasswordForm } from "./components/password-form";
import { Reminders } from "./components/reminders";
import { SettingsSection } from "./components/settings-section";
import { ThemeChoice } from "./components/theme-choice";

export function SettingsPage() {
  const { data: user } = useUser();
  const logout = useLogout();
  return (
    <Page title="Settings" description={user && `Signed in as ${user.email}`}>
      <div className="divide-y border-y">
        <SettingsSection title="Reminders" description="They appear under the bell in Fiveplate."><SavedReminders /></SettingsSection>
        <SettingsSection title="Theme"><ThemeChoice /></SettingsSection>
        <SettingsSection title="Password"><PasswordForm /></SettingsSection>
        <SettingsSection title="Account">
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>Sign out</Button>
            <DeleteAccount />
          </div>
        </SettingsSection>
      </div>
    </Page>
  );
}

function SavedReminders() {
  const profile = useProfile();
  if (profile.data) return <Reminders values={profile.data.reminders} />;
  if (profile.isError) return <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />;
  return <Skeleton className="h-72" />;
}
