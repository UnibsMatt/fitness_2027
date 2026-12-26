import { X } from "lucide-react";
import { Dialog as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";
import { controlText } from "@/components/messages";

export const Sheet = Primitive.Root;
export const SheetTrigger = Primitive.Trigger;
export const SheetClose = Primitive.Close;

const SIDES = {
  bottom: "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-card border-t pb-[calc(1.25rem+env(safe-area-inset-bottom))] animate-sheet-up",
  right: "inset-y-0 right-0 w-full max-w-md border-l animate-sheet-side",
};

interface SheetContentProps extends ComponentProps<typeof Primitive.Content> {
  side?: keyof typeof SIDES;
}

export function SheetContent({ className, children, side = "right", ...props }: SheetContentProps) {
  return (
    <Primitive.Portal>
      <Primitive.Overlay className="fixed inset-0 z-50 animate-overlay-in bg-black/60" />
      <Primitive.Content
        className={cn("fixed z-50 flex flex-col gap-4 overflow-y-auto bg-card p-5", SIDES[side], className)}
        {...props}
      >
        {children}
        <Primitive.Close className="absolute top-3 right-3 flex size-11 items-center justify-center rounded-control text-muted-foreground hover:bg-raised hover:text-foreground">
          <X className="size-5" aria-hidden />
          <span className="sr-only">{controlText.close}</span>
        </Primitive.Close>
      </Primitive.Content>
    </Primitive.Portal>
  );
}
export function SheetHeader({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1 pr-12", className)} {...props} />;
}
export function SheetFooter({ className, ...props }: ComponentProps<"div">) {
  return <div className={cn("mt-auto flex flex-col gap-2", className)} {...props} />;
}
export function SheetTitle({ className, ...props }: ComponentProps<typeof Primitive.Title>) {
  return <Primitive.Title className={cn("text-2xl", className)} {...props} />;
}
export function SheetDescription({ className, ...props }: ComponentProps<typeof Primitive.Description>) {
  return <Primitive.Description className={cn("text-muted-foreground", className)} {...props} />;
}
