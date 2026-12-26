import { Slider as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

export function Slider({ className, "aria-label": label, "aria-labelledby": labelledBy, ...props }: ComponentProps<typeof Primitive.Root>) {
  const thumbs = props.value ?? props.defaultValue ?? [0];
  return (
    <Primitive.Root className={cn("relative flex min-h-11 w-full touch-none items-center select-none", className)} {...props}>
      <Primitive.Track className="relative h-2 grow overflow-hidden rounded-full bg-raised">
        <Primitive.Range className="absolute h-full bg-primary" />
      </Primitive.Track>
      {thumbs.map((_, index) => (
        <Primitive.Thumb
          key={index}
          aria-label={label}
          aria-labelledby={labelledBy}
          className="relative block size-6 rounded-full border-2 border-primary bg-background after:absolute after:-inset-3"
        />
      ))}
    </Primitive.Root>
  );
}
