import { useRouteError } from "react-router";
import { Button } from "@/components/ui/button";
import { routeErrorText as t } from "@/routes/messages";

/** Shown when a page crashes or its code can't be downloaded, for example after a new release. */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="mx-auto max-w-xl px-4 py-16" role="alert">
      <h1 className="text-3xl">{t.heading}</h1>
      <p className="mt-3 mb-6 text-muted-foreground">
        {t.body}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.location.reload()}>{t.reload}</Button>
        <Button variant="outline" asChild><a href="/">{t.today}</a></Button>
      </div>
    </main>
  );
}
