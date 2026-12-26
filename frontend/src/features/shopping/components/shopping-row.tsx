import { X } from "lucide-react";

import { Checkbox } from "@/components/ui/checkbox";
import type { ShoppingItem } from "@/types/api";
import { cn } from "@/utils/cn";
import { ingredientAmount } from "@/utils/format";

import { useCheckItem, useRemoveItem } from "../hooks";
import { shoppingText } from "../messages";

/** The whole row is the target, so it can be hit one-handed with a basket on the other arm. */
export function ShoppingRow({ item, week }: { item: ShoppingItem; week: string }) {
  const check = useCheckItem(week);
  const remove = useRemoveItem(week);
  const amount = item.grams === null ? null : ingredientAmount(item);
  return (
    <li className="flex items-center border-b border-border">
      <label className="flex min-h-16 min-w-0 flex-1 items-center gap-4 py-2 select-none">
        <Checkbox
          className="size-7"
          checked={item.checked}
          onCheckedChange={(checked) => check.mutate({ id: item.id, checked: checked === true })}
        />
        <span className={cn("min-w-0 flex-1", item.checked && "text-muted-foreground")}>
          <span className={cn("block text-lg leading-snug font-medium break-words", item.checked && "line-through")}>
            {item.name}
          </span>
          {item.note && <span className="block text-sm text-muted-foreground">{item.note}</span>}
        </span>
        {amount && <span className="max-w-[45%] text-right tabular-nums">{amount}</span>}
      </label>
      {item.is_manual && (
        <button
          type="button"
          aria-label={shoppingText.row.remove(item.name)}
          disabled={remove.isPending}
          onClick={() => remove.mutate(item.id)}
          className="grid size-12 shrink-0 place-items-center rounded-control text-muted-foreground hover:bg-raised hover:text-foreground"
        >
          <X aria-hidden className="size-5" />
        </button>
      )}
    </li>
  );
}
