import { Choice } from "../components/choice";
import { EXPERIENCES, GOALS } from "../options";

export function GoalsSection() {
  return (
    <div className="grid gap-8">
      <Choice name="goals" legend="What do you want from these five months?" hint="Choose as many as you like." options={GOALS} multiple />
      <Choice name="experience" legend="How much have you trained with weights?" options={EXPERIENCES} />
    </div>
  );
}
