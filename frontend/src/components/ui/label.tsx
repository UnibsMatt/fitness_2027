import { Label as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

export function Label({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root className={cn("text-sm font-semibold", className)} {...props} />;
}
