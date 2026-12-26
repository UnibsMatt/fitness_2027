import { useFormContext } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { DIETS, EQUIPMENT, EXPERIENCES, GOALS, GYM_ACCESS, labelOf, WEEKDAYS } from "@/features/profile/options";
import { toInput, type ProfileForm } from "@/features/profile/schema";
import { ALLERGEN_LABELS, addDays, formatDate, formatMinutes, mondayOf, todayIso } from "@/utils/format";
import type { StartChoice } from "../api";
import { STEPS } from "../steps";
import { reviewText as t } from "../messages";
import { formatNumber } from "@/i18n";

function summaries(form: ProfileForm): string[] {
  const values = toInput(form);
  const list = (items: string[], empty: string) => (items.length ? items.join(", ") : empty);
  const days = [...values.training_weekdays].sort((a, b) => a - b).map((day) => labelOf(WEEKDAYS, day));
  return [
    t.about(values.first_name, `${formatDate(values.date_of_birth)} ${values.date_of_birth.slice(0, 4)}`, formatNumber(values.height_cm)),
    `${list(values.goals.map((goal) => labelOf(GOALS, goal)), "")}. ${labelOf(EXPERIENCES, values.experience)}`,
    `${labelOf(GYM_ACCESS, values.gym_access)}. ${list(values.equipment.map((item) => labelOf(EQUIPMENT, item)), values.gym_access === "home" ? t.noEquipment : t.usualEquipment)}`,
    t.schedule(days.join(", "), formatMinutes(values.session_minutes)),
    t.leavesOut(labelOf(DIETS, values.diet), list([...values.allergies.map((item) => ALLERGEN_LABELS[item.allergen]), ...values.exclusions], t.nothing)),
    t.kitchen(formatMinutes(values.max_prep_minutes), values.servings),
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
    { value: "this_week", label: t.thisWeek, hint: t.thisWeekHint },
    { value: "next_monday", label: t.nextMonday, hint: t.nextMondayHint(formatDate(addDays(mondayOf(todayIso()), 7), "long")) },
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
            <Button variant="ghost" size="sm" onClick={() => onEdit(index)} aria-label={t.changeSection(step.title)}>{t.change}</Button>
          </div>
        ))}
      </dl>
      <fieldset>
        <legend className="display mb-3 text-xl">{t.startLegend}</legend>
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
