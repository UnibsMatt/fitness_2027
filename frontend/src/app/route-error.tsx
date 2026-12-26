import { useRouteError } from "react-router";
import { Button } from "@/components/ui/button";

/** Shown when a page crashes or its code can't be downloaded, for example after a new release. */
export function RouteError() {
  const error = useRouteError();
  if (import.meta.env.DEV) console.error(error);
  return (
    <main className="mx-auto max-w-xl px-4 py-16" role="alert">
      <h1 className="text-3xl">This page dropped the bar</h1>
      <p className="mt-3 mb-6 text-muted-foreground">
        Your saved data is safe. Reload the page; if that doesn't help, go back to today and try again later.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Button variant="outline" asChild><a href="/">Go to today</a></Button>
      </div>
    </main>
  );
}
