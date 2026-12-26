import { Progress as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

/** `value` is 0-100. Pass an aria-label. */
export function Progress({ className, value, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root value={value} className={cn("h-2 w-full overflow-hidden rounded-full bg-raised", className)} {...props}>
      <Primitive.Indicator
        className="h-full rounded-full bg-phase transition-[width] duration-200 ease-out"
        style={{ width: `${Math.min(100, Math.max(0, value ?? 0))}%` }}
      />
    </Primitive.Root>
  );
}
