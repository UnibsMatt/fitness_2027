import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useSaveFood } from "../hooks";

export function SaveFoodButton({ source, id, name }: { source: "usda" | "products"; id: string; name: string }) {
  const save = useSaveFood(source);
  if (save.isSuccess) {
    const blocked = save.data.blocked_by;
    return (
      <p role="status" className="flex min-h-11 items-center gap-2 text-sm">
        <Check aria-hidden className="size-4" />
        {blocked.length > 0 ? `Saved, but not for you: ${blocked.join(", ")}` : "Saved"}
      </p>
    );
  }
  return (
    <Button
      variant="outline"
      className="h-11"
      aria-label={`Save ${name}`}
      disabled={save.isPending}
      onClick={() => save.mutate(id)}
    >
      {save.isPending ? "Saving…" : "Save"}
    </Button>
  );
}
