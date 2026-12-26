import { useState } from "react";

import { ProgressDisc } from "@/components/plates";
import { EmptyState } from "@/components/layout/page";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import type { ShoppingItem, ShoppingList } from "@/types/api";
import { CATEGORY_LABELS } from "@/utils/format";

import { groupItems } from "../group-items";
import { AddItemForm } from "./add-item-form";
import { ShoppingRow } from "./shopping-row";

interface SectionProps {
  id: string;
  title: string;
  hint?: string;
  items: ShoppingItem[];
  hidden: boolean;
  week: string;
}

function Section({ id, title, hint, items, hidden, week }: SectionProps) {
  const visible = hidden ? items.filter((item) => !item.checked) : items;
  if (visible.length === 0) return null;
  return (
    <section aria-labelledby={id} className="break-inside-avoid">
      <h2 id={id} className="text-xl">
        {title}
      </h2>
      {hint && <p className="mt-1 text-sm text-muted-foreground">{hint}</p>}
      <ul className="mt-1">
        {visible.map((item) => (
          <ShoppingRow key={item.id} item={item} week={week} />
        ))}
      </ul>
    </section>
  );
}

export function ShoppingChecklist({ list, week }: { list: ShoppingList; week: string }) {
  const [hideChecked, setHideChecked] = useState(false);
  const toBuy = list.items.filter((item) => !item.in_pantry);
  const pantry = list.items.filter((item) => item.in_pantry);
  const done = toBuy.filter((item) => item.checked).length;
  const left = toBuy.length - done;
  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ProgressDisc value={toBuy.length ? done / toBuy.length : 0} label={`${done} of ${toBuy.length} items ticked`} size={88}>
          <span className="display text-xl tabular-nums">{left}</span>
        </ProgressDisc>
        <p className="min-w-44 flex-1 text-lg font-semibold" aria-live="polite">
          {toBuy.length === 0 ? "Nothing to buy" : left === 0 ? "All in the basket" : `${left} of ${toBuy.length} left to find`}
        </p>
        <Label className="flex min-h-11 items-center gap-3">
          <Switch checked={hideChecked} onCheckedChange={setHideChecked} />
          Hide ticked
        </Label>
      </div>
      {list.items.length === 0 && (
        <EmptyState title="The list is empty" body="Your planned meals need nothing. Add your own items below." />
      )}
      <div className="gap-x-12 lg:columns-2 [&>section]:mb-8">
        {groupItems(toBuy).map((group) => (
          <Section
            key={group.category}
            id={`section-${group.category}`}
            title={CATEGORY_LABELS[group.category]}
            items={group.items}
            hidden={hideChecked}
            week={week}
          />
        ))}
        <Section
          id="section-pantry"
          title="Probably at home"
          hint="From your pantry list. Tick them once you've checked there is enough."
          items={pantry}
          hidden={hideChecked}
          week={week}
        />
      </div>
      <AddItemForm week={week} listId={list.id} />
    </div>
  );
}
