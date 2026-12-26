import { Tooltip as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

export const TooltipProvider = Primitive.Provider;
export const TooltipTrigger = Primitive.Trigger;

/** Brings its own provider, so it works anywhere, tests included. */
export function Tooltip(props: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Provider delayDuration={200}>
      <Primitive.Root {...props} />
    </Primitive.Provider>
  );
}
export function TooltipContent({ className, sideOffset = 6, ...props }: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        sideOffset={sideOffset}
        collisionPadding={8}
        className={cn("z-50 max-w-64 animate-pop-in rounded-control border bg-popover px-3 py-2 text-sm", className)}
        {...props}
      />
    </Primitive.Portal>
  );
}
