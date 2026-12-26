import { Skeleton } from "@/components/ui/skeleton";

import { nutritionText } from "../messages";

/** Plates with a line beside them: the shape most food lists load into. */
export function ListSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="grid gap-5 py-3">
      <span className="sr-only">{nutritionText.common.loading}</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4">
          <Skeleton className="size-16 shrink-0 rounded-full" />
          <div className="grid flex-1 gap-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-full max-w-72" />
          </div>
        </div>
      ))}
    </div>
  );
}
