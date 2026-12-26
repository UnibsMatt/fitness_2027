import { Check } from "lucide-react";
import { Checkbox as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

/** Drawn at 24px; the invisible ::after makes the touch target 44px. */
export function Checkbox({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      className={cn(
        "relative size-6 shrink-0 rounded-md border-2 border-input transition-colors duration-150 after:absolute after:-inset-3 disabled:opacity-50 data-[state=checked]:animate-press data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground",
        className,
      )}
      {...props}
    >
      <Primitive.Indicator className="flex items-center justify-center">
        <Check className="size-4" strokeWidth={3.5} aria-hidden />
      </Primitive.Indicator>
    </Primitive.Root>
  );
}
