import { Switch } from "@/components/ui/switch";
import type { ReminderKind } from "@/types/api";
import { useSaveReminders } from "../hooks";

const REMINDERS: { kind: ReminderKind; label: string; hint: string }[] = [
  { kind: "workout", label: "Workout today", hint: "On your training days" },
  { kind: "log_workout", label: "Log your workout", hint: "When a workout is still open" },
  { kind: "meal_plan", label: "Meal plan", hint: "When it's time to plan the next week" },
  { kind: "sunday_prep", label: "Sunday prep", hint: "Cook ahead for the week" },
  { kind: "weekly_review", label: "Weekly review", hint: "A few questions that shape your next week" },
];

export function Reminders({ values }: { values: Record<ReminderKind, boolean> }) {
  const save = useSaveReminders();
  return (
    <ul className="divide-y">
      {REMINDERS.map(({ kind, label, hint }) => (
        <li key={kind}>
          <label className="flex min-h-14 items-center justify-between gap-4 py-2">
            <span>
              <span className="block font-medium">{label}</span>
              <span className="block text-sm text-muted-foreground">{hint}</span>
            </span>
            <Switch aria-label={label} checked={values[kind]} onCheckedChange={(checked) => save.mutate({ [kind]: checked })} />
          </label>
        </li>
      ))}
    </ul>
  );
}
