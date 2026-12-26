import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";

import { useSaveFood } from "../hooks";
import { nutritionText } from "../messages";

export function SaveFoodButton({ source, id, name }: { source: "usda" | "products"; id: string; name: string }) {
  const save = useSaveFood(source);
  if (save.isSuccess) {
    const blocked = save.data.blocked_by;
    return (
      <p role="status" className="flex min-h-11 items-center gap-2 text-sm">
        <Check aria-hidden className="size-4" />
        {blocked.length > 0 ? nutritionText.lookup.savedBlocked(blocked.join(", ")) : nutritionText.lookup.savedDone}
      </p>
    );
  }
  return (
    <Button
      variant="outline"
     
      aria-label={nutritionText.lookup.saveFood(name)}
      disabled={save.isPending}
      onClick={() => save.mutate(id)}
    >
      {save.isPending ? nutritionText.common.saving : nutritionText.common.save}
    </Button>
  );
}
