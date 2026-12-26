import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/services/client";

function problem(error: unknown, source: string): { title: string; body: string } {
  const status = error instanceof ApiError ? error.status : 0;
  if (status === 404) {
    return { title: "No product has this barcode", body: "Check the digits, or search by name instead." };
  }
  if (status === 429) return { title: "That was a lot of searches", body: "Wait a minute, then try again." };
  return {
    title: `${source} isn't answering right now`,
    body: "This is on their side, and it usually passes. Your own catalogue still works.",
  };
}

interface LookupResultsProps<T> {
  query: UseQueryResult<T[]>;
  asked: boolean;
  source: string;
  intro: string;
  children: (item: T) => ReactNode;
}

export function LookupResults<T>({ query, asked, source, intro, children }: LookupResultsProps<T>) {
  if (!asked) return <p className="max-w-[60ch] py-6 text-muted-foreground">{intro}</p>;
  if (query.isPending) {
    return (
      <div role="status" aria-label="Searching" className="grid gap-4 py-6">
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
        <Skeleton className="h-20" />
      </div>
    );
  }
  if (query.isError) {
    const { title, body } = problem(query.error, source);
    return (
      <div role="alert" className="py-8">
        <p className="text-lg font-semibold">{title}</p>
        <p className="mt-1 mb-4 text-muted-foreground">{body}</p>
        <Button variant="outline" className="h-11" disabled={query.isFetching} onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  if (query.data.length === 0) {
    return <p className="py-6 text-muted-foreground">Nothing found. Try a shorter or more general word.</p>;
  }
  return <ul className="divide-y divide-border">{query.data.map(children)}</ul>;
}
