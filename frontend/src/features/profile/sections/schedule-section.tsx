import { useFormContext } from "react-hook-form";
import { Choice } from "../components/choice";
import { DAYS_PER_WEEK, SESSION_MINUTES, WEEKDAYS } from "../options";
import type { ProfileForm } from "../schema";

const SPREAD = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] };

export function ScheduleSection() {
  const { setValue } = useFormContext<ProfileForm>();
  return (
    <div className="grid gap-8">
      <Choice
        name="days_per_week"
        legend="How many days a week?"
        options={DAYS_PER_WEEK}
        onPick={(days) => setValue("training_weekdays", SPREAD[days], { shouldDirty: true, shouldValidate: true })}
      />
      <Choice name="training_weekdays" legend="Which days suit you?" hint="The others are rest days. Muscles grow then." options={WEEKDAYS} multiple />
      <Choice name="session_minutes" legend="How long is a session, warm-up included?" options={SESSION_MINUTES} />
    </div>
  );
}
