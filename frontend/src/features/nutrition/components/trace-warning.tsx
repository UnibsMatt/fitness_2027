import { cn } from "@/utils/cn";

/** The one thing the app cannot know: what is on the pack in the user's hand. */
export function TraceWarning({ className }: { className?: string }) {
  return (
    <p className={cn("max-w-[65ch] text-sm text-muted-foreground", className)}>
      Always read the label on the pack. Recipes and traces ("may contain") change, and we can't see them from here.
    </p>
  );
}
