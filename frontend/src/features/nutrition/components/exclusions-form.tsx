import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";

import type { Exclusions } from "../api";
import { useSaveExclusions } from "../hooks";
import { nutritionText } from "../messages";
import { AllergenRules } from "./allergen-rules";
import { TraceWarning } from "./trace-warning";
import { addFood, UnwantedFoods } from "./unwanted-foods";

const text = nutritionText.exclusions;

const signature = ({ allergies, exclusions }: Exclusions) =>
  JSON.stringify([allergies.map((rule) => `${rule.allergen}:${rule.kind}`).sort(), [...exclusions].sort()]);

export function ExclusionsForm({ saved }: { saved: Exclusions }) {
  const [allergies, setAllergies] = useState(saved.allergies);
  const [exclusions, setExclusions] = useState(saved.exclusions);
  const [draft, setDraft] = useState("");
  const save = useSaveExclusions();
  // A food typed but not added yet still counts: leaving it out silently would be unsafe.
  const next = { allergies, exclusions: addFood(exclusions, draft) };
  const changed = signature(next) !== signature(saved);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setExclusions(next.exclusions);
    setDraft("");
    save.mutate(next);
  };

  return (
    <form onSubmit={submit} className="grid gap-10">
      <section aria-labelledby="allergies-title" className="rounded-card border border-border bg-card p-4 sm:p-6">
        <h2 id="allergies-title" className="text-2xl">
          {text.allergiesTitle}
        </h2>
        <p className="mt-2 mb-4 max-w-[65ch] text-muted-foreground">
          {text.allergiesBody}
        </p>
        <AllergenRules rules={allergies} onChange={setAllergies} />
        <TraceWarning className="mt-5" />
      </section>

      <section aria-labelledby="unwanted-title" className="px-4 sm:px-6">
        <h2 id="unwanted-title" className="text-2xl">
          {text.unwantedTitle}
        </h2>
        <p className="mt-2 mb-5 max-w-[65ch] text-muted-foreground">
          {text.unwantedBody}
        </p>
        <UnwantedFoods foods={exclusions} draft={draft} onChange={setExclusions} onDraftChange={setDraft} />
      </section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-card border border-border bg-background p-4 lg:bottom-4">
        <Button type="submit" disabled={!changed || save.isPending}>
          {save.isPending ? nutritionText.common.saving : text.saveRules}
        </Button>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground" aria-live="polite">
          {changed ? text.changed : text.saved}
        </p>
      </div>
    </form>
  );
}
