import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DIETS, EQUIPMENT, EXPERIENCES, GOALS, GYM_ACCESS, labelOf, WEEKDAYS } from "@/features/profile/options";
import { toInput, type ProfileForm } from "@/features/profile/schema";
import { ALLERGEN_LABELS, addDays, formatDate, formatMinutes, mondayOf, todayIso } from "@/utils/format";
import type { StartChoice } from "../api";
import { STEPS } from "../steps";

function summaries(form: ProfileForm): string[] {
  const values = toInput(form);
  const list = (items: string[], empty: string) => (items.length ? items.join(", ") : empty);
  const days = [...values.training_weekdays].sort((a, b) => a - b).map((day) => labelOf(WEEKDAYS, day));
  return [
    `${values.first_name}, born ${formatDate(values.date_of_birth)} ${values.date_of_birth.slice(0, 4)}, ${values.height_cm} cm`,
    `${list(values.goals.map((goal) => labelOf(GOALS, goal)), "")}. ${labelOf(EXPERIENCES, values.experience)}`,
    `${labelOf(GYM_ACCESS, values.gym_access)}. ${list(values.equipment.map((item) => labelOf(EQUIPMENT, item)), values.gym_access === "home" ? "No equipment" : "All the usual equipment")}`,
    `${days.join(", ")}, ${formatMinutes(values.session_minutes)} each`,
    `${labelOf(DIETS, values.diet)}. Leaves out: ${list([...values.allergies.map((item) => ALLERGEN_LABELS[item.allergen]), ...values.exclusions], "nothing")}`,
    `Up to ${formatMinutes(values.max_prep_minutes)} on weekdays, for ${values.servings} ${values.servings === 1 ? "person" : "people"}`,
  ];
}

interface ReviewStepProps {
  start: StartChoice;
  onStart: (start: StartChoice) => void;
  onEdit: (step: number) => void;
}

export function ReviewStep({ start, onStart, onEdit }: ReviewStepProps) {
  const lines = summaries(useFormContext<ProfileForm>().getValues());
  const choices: { value: StartChoice; label: string; hint: string }[] = [
    { value: "this_week", label: "This week", hint: "Join in with the training days that are left" },
    { value: "next_monday", label: "Next Monday", hint: `${formatDate(addDays(mondayOf(todayIso()), 7), "long")}, with time to shop first` },
  ];
  return (
    <div className="grid gap-8">
      <dl className="divide-y rounded-card border bg-card">
        {STEPS.map((step, index) => (
          <div key={step.title} className="flex items-start justify-between gap-3 py-3 pr-2 pl-4">
            <div className="min-w-0">
              <dt className="text-sm text-muted-foreground">{step.title}</dt>
              <dd className="break-words">{lines[index]}</dd>
            </div>
            <Button variant="ghost" size="sm" onClick={() => onEdit(index)} aria-label={`Change ${step.title.toLowerCase()}`}>Change</Button>
          </div>
        ))}
      </dl>
      <fieldset>
        <legend className="display mb-3 text-xl">When do you want to start?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {choices.map((choice) => (
            <label key={choice.value} className="flex items-start gap-3 rounded-card border border-input p-4 hover:bg-raised has-checked:border-foreground has-checked:bg-raised has-focus-visible:outline-2 has-focus-visible:outline-foreground">
              <input type="radio" name="start" checked={start === choice.value} onChange={() => onStart(choice.value)} className="mt-1 size-5 accent-(--primary)" />
              <span>
                <span className="block font-semibold">{choice.label}</span>
                <span className="block text-sm text-muted-foreground">{choice.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
