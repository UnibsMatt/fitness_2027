import { Switch } from "@/components/ui/switch";
import type { ReminderKind } from "@/types/api";
import { useSaveReminders } from "../hooks";
import { reminderText } from "../messages";

const KINDS: ReminderKind[] = ["workout", "log_workout", "meal_plan", "sunday_prep", "weekly_review"];

export function Reminders({ values }: { values: Record<ReminderKind, boolean> }) {
  const save = useSaveReminders();
  return (
    <ul className="divide-y">
      {KINDS.map((kind) => ({ kind, ...reminderText[kind] })).map(({ kind, label, hint }) => (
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
