import { WifiOff } from "lucide-react";
import { Suspense, useEffect } from "react";
import { Link, Outlet, ScrollRestoration } from "react-router";
import { useCurrentPhase } from "@/hooks/use-current-phase";
import { useOnline } from "@/hooks/use-online";
import { Brand } from "./brand";
import { NotificationsPopover } from "./notifications-popover";
import { PageSkeleton } from "./page";
import { SideRail } from "./side-rail";
import { TabBar } from "./tab-bar";

export function AppLayout() {
  const phase = useCurrentPhase();
  // On <html>, so dialogs and sheets, which render outside this tree, get the colour too.
  useEffect(() => {
    document.documentElement.dataset.phase = String(phase);
  }, [phase]);

  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only z-50 rounded-control bg-primary px-4 py-3 text-primary-foreground focus:not-sr-only focus:fixed focus:top-3 focus:left-3">
        Skip to content
      </a>
      <SideRail />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between border-b pr-2 pl-4 lg:hidden print:hidden">
          <Link to="/" aria-label="Fiveplate, today"><Brand className="text-lg" /></Link>
          <NotificationsPopover />
        </header>
        <OfflineNotice />
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 pb-[calc(4rem+env(safe-area-inset-bottom))] outline-none lg:pb-0">
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <TabBar />
      <ScrollRestoration />
    </div>
  );
}

function OfflineNotice() {
  const online = useOnline();
  return (
    <div role="status">
      {!online && (
        <p className="flex items-center gap-3 border-b bg-raised px-4 py-2.5 text-sm">
          <WifiOff className="size-5 shrink-0" aria-hidden />
          You're offline. What you see may be out of date. Keep this page open and your changes are sent when you're back.
        </p>
      )}
    </div>
  );
}
