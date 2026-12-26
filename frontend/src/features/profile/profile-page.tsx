import { ErrorState, Page, PageSkeleton } from "@/components/layout/page";
import { Notices } from "@/features/training/workout/notices";
import { useProfile } from "@/hooks/use-profile";
import { ProfileForm } from "./components/profile-form";

export function ProfilePage() {
  const profile = useProfile();
  if (profile.isPending) return <PageSkeleton />;
  return (
    <Page title="Profile" description="Your plan is built from these answers. Change them whenever life changes.">
      {profile.data ? (
        <div className="space-y-6">
          <Notices notices={profile.data.policy.notices} />
          <ProfileForm profile={profile.data} />
        </div>
      ) : (
        <ErrorState error={profile.error} onRetry={() => void profile.refetch()} />
      )}
    </Page>
  );
}
