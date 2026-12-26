import { cn } from "@/utils/cn";

import { nutritionText } from "../messages";

/** The one thing the app cannot know: what is on the pack in the user's hand. */
export function TraceWarning({ className }: { className?: string }) {
  return (
    <p className={cn("max-w-[65ch] text-sm text-muted-foreground", className)}>
      {nutritionText.traceWarning}
    </p>
  );
}
