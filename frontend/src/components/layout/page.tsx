import { useEffect, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/services/client";
import { layoutText as t } from "@/components/messages";

interface PageProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}

export function Page({ title, description, actions, children }: PageProps) {
  useEffect(() => {
    document.title = `${title} | Fiveplate`;
  }, [title]);

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
        <div className="min-w-0 space-y-2">
          <h1 className="text-3xl lg:text-4xl">{title}</h1>
          {description && <div className="max-w-prose text-muted-foreground">{description}</div>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </header>
      {children}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const message = error instanceof ApiError ? error.message : t.loadFailed;
  return (
    <div role="alert" className="rounded-card border bg-card p-6 sm:p-8">
      <h2 className="text-xl">{t.didNotLoad}</h2>
      <p className="mt-2 mb-5 max-w-prose text-muted-foreground">{message}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}>{t.tryAgain}</Button>}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  body: ReactNode;
  action?: ReactNode;
}

export function EmptyState({ title, body, action }: EmptyStateProps) {
  return (
    <div className="rounded-card border border-dashed border-input p-6 sm:p-10">
      <h2 className="text-2xl">{title}</h2>
      <div className="mt-2 max-w-prose text-muted-foreground">{body}</div>
      {action && <div className="mt-5 flex flex-wrap gap-2">{action}</div>}
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div role="status" className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <span className="sr-only">{t.loading}</span>
      <Skeleton className="mb-8 h-10 w-56" />
      <Skeleton className="mb-4 h-64 rounded-card" />
      <div className="grid gap-4 sm:grid-cols-2">
        <Skeleton className="h-40 rounded-card" />
        <Skeleton className="h-40 rounded-card" />
      </div>
    </div>
  );
}
