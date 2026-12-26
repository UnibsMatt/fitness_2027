import { Choice } from "../components/choice";
import { EXPERIENCES, GOALS } from "../options";
import { fieldText as t } from "../messages";

export function GoalsSection() {
  return (
    <div className="grid gap-8">
      <Choice name="goals" legend={t.goals} hint={t.goalsHint} options={GOALS} multiple />
      <Choice name="experience" legend={t.experience} options={EXPERIENCES} />
    </div>
  );
}
