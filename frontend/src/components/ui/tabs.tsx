import { Tabs as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/utils/cn";

export const Tabs = Primitive.Root;

export function TabsList({ className, ...props }: ComponentProps<typeof Primitive.List>) {
  return (
    <Primitive.List
      className={cn("flex max-w-full gap-1 overflow-x-auto rounded-control border bg-card p-1", className)}
      {...props}
    />
  );
}
export function TabsTrigger({ className, ...props }: ComponentProps<typeof Primitive.Trigger>) {
  return (
    <Primitive.Trigger
      className={cn(
        "min-h-11 flex-1 rounded-md px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors duration-150 -outline-offset-2 hover:text-foreground data-[state=active]:bg-raised data-[state=active]:text-foreground lg:min-h-9",
        className,
      )}
      {...props}
    />
  );
}
export function TabsContent({ className, ...props }: ComponentProps<typeof Primitive.Content>) {
  return <Primitive.Content className={cn("mt-4", className)} {...props} />;
}
