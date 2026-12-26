import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { FoodCategory } from "@/types/api";
import { CATEGORY_LABELS } from "@/utils/format";

import { CATEGORIES } from "../group-items";
import { useAddItem } from "../hooks";
import { shoppingText } from "../messages";

const text = shoppingText.addItem;

export function AddItemForm({ week, listId }: { week: string; listId: string }) {
  const add = useAddItem(week, listId);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [category, setCategory] = useState<FoodCategory>("other");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === "") return;
    add.mutate(
      { name: name.trim(), category, note: note.trim() },
      {
        onSuccess: () => {
          setName("");
          setNote("");
        },
      },
    );
  };
  return (
    <form onSubmit={submit} aria-labelledby="add-item-title" className="grid max-w-xl gap-3">
      <h2 id="add-item-title" className="text-xl">
        {text.title}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="item-name">{text.item}</Label>
          <Input
            id="item-name"
            maxLength={80}
            placeholder={text.placeholder}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="item-note">{text.note}</Label>
          <Input id="item-note" maxLength={120} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
      </div>
      <div className="flex gap-3">
        <Select value={category} onValueChange={(value) => setCategory(value as FoodCategory)}>
          <SelectTrigger aria-label={text.section} className="flex-1">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CATEGORIES.map((value) => (
              <SelectItem key={value} value={value}>
                {CATEGORY_LABELS[value]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="submit" disabled={name.trim() === "" || add.isPending}>
          {add.isPending ? text.adding : text.add}
        </Button>
      </div>
    </form>
  );
}
