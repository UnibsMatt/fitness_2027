import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const SUGGESTIONS = ["mushrooms", "fish", "peanuts", "olives", "aubergine", "coriander", "tofu", "blue cheese"];

/** Adds a food once, whatever its capitals or spacing. */
export function addFood(foods: string[], text: string): string[] {
  const name = text.trim().replace(/\s+/g, " ").toLowerCase();
  return name === "" || foods.some((food) => food.toLowerCase() === name) ? foods : [...foods, name];
}

interface UnwantedFoodsProps {
  foods: string[];
  draft: string;
  onChange: (foods: string[]) => void;
  onDraftChange: (draft: string) => void;
}

export function UnwantedFoods({ foods, draft, onChange, onDraftChange }: UnwantedFoodsProps) {
  const add = () => {
    onChange(addFood(foods, draft));
    onDraftChange("");
  };
  const suggestions = SUGGESTIONS.filter((name) => !foods.some((food) => food.toLowerCase() === name));
  return (
    <div className="grid gap-4">
      <div className="max-w-md">
        <Label htmlFor="unwanted-food">Food to leave out</Label>
        <div className="mt-2 flex gap-2">
          <Input
            id="unwanted-food"
            className="h-11"
            placeholder="For example, mushrooms"
            maxLength={60}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <Button type="button" variant="secondary" className="h-11" disabled={draft.trim() === ""} onClick={add}>
            Add
          </Button>
        </div>
      </div>
      {foods.length > 0 ? (
        <ul aria-label="Foods you leave out" className="flex flex-wrap gap-2">
          {foods.map((food) => (
            <li key={food} className="flex items-center rounded-full bg-muted pl-4 font-medium">
              {food}
              <button
                type="button"
                aria-label={`Remove ${food}`}
                onClick={() => onChange(foods.filter((entry) => entry !== food))}
                className="grid size-11 place-items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">Nothing left out yet.</p>
      )}
      {suggestions.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground">Often left out</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={`Leave out ${name}`}
                onClick={() => onChange(addFood(foods, name))}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Plus aria-hidden className="size-4" /> {name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
