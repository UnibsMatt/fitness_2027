import { useFormContext, useWatch } from "react-hook-form";
import { Choice } from "../components/choice";
import { DAYS_PER_WEEK, SESSION_MINUTES, WEEKDAYS } from "../options";
import { sessionLimits, type ProfileForm } from "../schema";
import { fieldText as t } from "../messages";

const SPREAD = { 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 4, 5] };

export function ScheduleSection() {
  const { control, setValue } = useFormContext<ProfileForm>();
  const [date_of_birth, needs_professional_review, gym_access] = useWatch({ control, name: ["date_of_birth", "needs_professional_review", "gym_access"] });
  const limits = sessionLimits({ date_of_birth, needs_professional_review, gym_access });
  return (
    <div className="grid gap-8">
      <Choice
        name="days_per_week"
        legend={t.days}
        options={DAYS_PER_WEEK}
        onPick={(days) => setValue("training_weekdays", SPREAD[days], { shouldDirty: true, shouldValidate: true })}
      />
      <Choice name="training_weekdays" legend={t.weekdays} hint={t.weekdaysHint} options={WEEKDAYS} multiple />
      <Choice
        name="session_minutes"
        legend={t.session}
        hint={gym_access === "home" ? t.sessionHomeHint : t.sessionGymHint}
        options={SESSION_MINUTES.filter(({ value }) => value >= limits.min && value <= limits.max)}
      />
    </div>
  );
}
