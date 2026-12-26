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
import { LanguageSetting } from "./components/language-setting";
import { settingsText as t } from "./messages";

export function SettingsPage() {
  const { data: user } = useUser();
  const logout = useLogout();
  return (
    <Page title={t.title} description={user && t.signedInAs(user.email)}>
      <div className="divide-y border-y">
        <SettingsSection title={t.reminders} description={t.remindersDescription}><SavedReminders /></SettingsSection>
        <SettingsSection title={t.theme}><ThemeChoice /></SettingsSection>
        <SettingsSection title={t.language}><LanguageSetting /></SettingsSection>
        <SettingsSection title={t.password}><PasswordForm /></SettingsSection>
        <SettingsSection title={t.account}>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={logout.isPending} onClick={() => logout.mutate()}>{t.signOut}</Button>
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
