import { Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { nutritionText } from "../messages";

const text = nutritionText.unwanted;
const SUGGESTIONS: readonly string[] = text.suggestions;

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
        <Label htmlFor="unwanted-food">{text.label}</Label>
        <div className="mt-2 flex gap-2">
          <Input
            id="unwanted-food"
           
            placeholder={text.placeholder}
            maxLength={60}
            value={draft}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              add();
            }}
          />
          <Button type="button" variant="secondary" disabled={draft.trim() === ""} onClick={add}>
            {text.add}
          </Button>
        </div>
      </div>
      {foods.length > 0 ? (
        <ul aria-label={text.listLabel} className="flex flex-wrap gap-2">
          {foods.map((food) => (
            <li key={food} className="flex items-center rounded-full bg-raised pl-4 font-medium">
              {food}
              <button
                type="button"
                aria-label={text.remove(food)}
                onClick={() => onChange(foods.filter((entry) => entry !== food))}
                className="grid size-11 place-items-center rounded-full"
              >
                <X aria-hidden className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted-foreground">{text.empty}</p>
      )}
      {suggestions.length > 0 && (
        <div>
          <p className="text-sm text-muted-foreground">{text.often}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {suggestions.map((name) => (
              <button
                key={name}
                type="button"
                aria-label={text.leaveOut(name)}
                onClick={() => onChange(addFood(foods, name))}
                className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-4 hover:bg-raised"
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
