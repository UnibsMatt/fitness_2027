import { useEffect } from "react";
import { Brand } from "@/components/layout/brand";
import { Button } from "@/components/ui/button";
import { useLogout } from "@/features/auth/hooks";
import { useUser } from "@/hooks/use-user";
import { Wizard } from "./components/wizard";
import { onboardingText as t } from "./messages";

export function OnboardingPage() {
  const { data: user } = useUser();
  const logout = useLogout();
  useEffect(() => {
    document.title = t.documentTitle;
  }, []);
  if (!user) return null; // the guard only opens this page for a signed-in user
  return (
    <div className="mx-auto max-w-2xl px-4 pt-5 pb-16 sm:px-6">
      <header className="mb-10 flex items-center justify-between">
        <Brand />
        <Button variant="ghost" size="sm" onClick={() => logout.mutate()}>{t.signOut}</Button>
      </header>
      <main><Wizard userId={user.id} /></main>
    </div>
  );
}
