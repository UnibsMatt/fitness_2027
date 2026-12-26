import { Suspense, type ReactNode } from "react";
import { Navigate, Outlet, useLocation } from "react-router";
import { ErrorState, PageSkeleton } from "@/components/layout/page";
import { useSavedLocale } from "@/hooks/use-saved-locale";
import { useUser } from "@/hooks/use-user";
import type { User } from "@/types/api";

function WithUser({ children }: { children: (user: User | null) => ReactNode }) {
  const user = useUser();
  useSavedLocale(user.data);
  if (user.isPending) return <PageSkeleton />;
  if (user.isError) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16">
        <ErrorState error={user.error} onRetry={() => void user.refetch()} />
      </main>
    );
  }
  return children(user.data);
}

const outlet = (
  <Suspense fallback={<PageSkeleton />}>
    <Outlet />
  </Suspense>
);

/** Login and registration. Signing in moves on by itself, back to where the visitor was heading. */
export function GuestOnly() {
  const from = (useLocation().state as { from?: string } | null)?.from ?? "/";
  return <WithUser>{(user) => (user ? <Navigate to={user.onboarded ? from : "/onboarding"} replace /> : outlet)}</WithUser>;
}

function toLogin(from: string) {
  return <Navigate to="/login" state={{ from }} replace />;
}

export function NeedsOnboarding() {
  return <WithUser>{(user) => (!user ? toLogin("/") : user.onboarded ? <Navigate to="/" replace /> : outlet)}</WithUser>;
}

export function SignedIn() {
  const { pathname, search } = useLocation();
  return (
    <WithUser>
      {(user) => (!user ? toLogin(pathname + search) : user.onboarded ? <Outlet /> : <Navigate to="/onboarding" replace />)}
    </WithUser>
  );
}
