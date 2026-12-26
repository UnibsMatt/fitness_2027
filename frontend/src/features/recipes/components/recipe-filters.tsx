import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/utils/cn";

import type { RecipeFilters as Filters } from "../api";
import { recipesText } from "../messages";
import { RECIPE_SLOTS } from "../recipe-options";

const TIMES = [15, 30, 45, 60];
const text = recipesText.filters;

interface RecipeFiltersProps {
  filters: Filters;
  onChange: (change: Partial<Filters>) => void;
}

export function RecipeFilters({ filters, onChange }: RecipeFiltersProps) {
  return (
    <div role="search" className="grid gap-4">
      <div className="flex flex-wrap gap-3">
        <Input
          type="search" maxLength={60}
          className="max-w-md flex-[1_1_14rem]"
          aria-label={text.searchLabel}
          placeholder={text.searchPlaceholder}
          value={filters.q ?? ""}
          onChange={(event) => onChange({ q: event.target.value })}
        />
        <Select
          value={String(filters.max_minutes ?? "any")}
          onValueChange={(value) => onChange({ max_minutes: value === "any" ? undefined : Number(value) })}
        >
          <SelectTrigger aria-label={text.longest} className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">{text.anyTime}</SelectItem>
            {TIMES.map((minutes) => (
              <SelectItem key={minutes} value={String(minutes)}>
                {text.upTo(minutes)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div role="group" aria-label={text.meal} className="flex flex-wrap gap-2">
        {[{ value: undefined, label: text.allMeals }, ...RECIPE_SLOTS].map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={filters.slot === value}
            onClick={() => onChange({ slot: value })}
            className={cn(
              "min-h-11 rounded-full border border-border px-4 font-medium",
              filters.slot === value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-raised",
            )}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-x-8">
        <Label className="flex min-h-11 items-center gap-3">
          <Checkbox
            checked={filters.favorites ?? false}
            onCheckedChange={(checked) => onChange({ favorites: checked === true })}
          />
          {text.favorites}
        </Label>
        <Label className="flex min-h-11 items-center gap-3">
          <Checkbox
            checked={filters.include_blocked ?? false}
            onCheckedChange={(checked) => onChange({ include_blocked: checked === true })}
          />
          {text.blocked}
        </Label>
      </div>
    </div>
  );
}
