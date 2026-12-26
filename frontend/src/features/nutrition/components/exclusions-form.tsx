import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";

import type { Exclusions } from "../api";
import { useSaveExclusions } from "../hooks";
import { AllergenRules } from "./allergen-rules";
import { TraceWarning } from "./trace-warning";
import { addFood, UnwantedFoods } from "./unwanted-foods";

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
      <section aria-labelledby="allergies-title" className="rounded-[14px] border border-border bg-card p-4 sm:p-6">
        <h2 id="allergies-title" className="text-2xl">
          Allergies and intolerances
        </h2>
        <p className="mt-2 mb-4 max-w-[65ch] text-muted-foreground">
          Foods that make you ill. These are the 14 allergens that must be declared on food sold in the EU. A food whose
          allergens we can't confirm is left out too.
        </p>
        <AllergenRules rules={allergies} onChange={setAllergies} />
        <TraceWarning className="mt-5" />
      </section>

      <section aria-labelledby="unwanted-title" className="px-4 sm:px-6">
        <h2 id="unwanted-title" className="text-2xl">
          Foods you just don't want
        </h2>
        <p className="mt-2 mb-5 max-w-[65ch] text-muted-foreground">
          Taste, habit or belief: no reason needed. If a food makes you ill, add it above instead, so that it is treated
          as an allergen.
        </p>
        <UnwantedFoods foods={exclusions} draft={draft} onChange={setExclusions} onDraftChange={setDraft} />
      </section>

      <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-[14px] border border-border bg-background p-4 lg:bottom-4">
        <Button type="submit" className="h-11" disabled={!changed || save.isPending}>
          {save.isPending ? "Saving…" : "Save rules"}
        </Button>
        <p className="min-w-0 flex-1 text-sm text-muted-foreground" aria-live="polite">
          {changed ? "Upcoming meals that break these rules will be replaced." : "Your rules are saved."}
        </p>
      </div>
    </form>
  );
}
