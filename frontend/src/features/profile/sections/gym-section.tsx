import { useFormContext } from "react-hook-form";
import type { GymAccess } from "@/types/api";
import { Choice } from "../components/choice";
import { EQUIPMENT, GYM_ACCESS } from "../options";
import type { ProfileForm } from "../schema";

export function GymSection() {
  const { getValues, setValue } = useFormContext<ProfileForm>();
  // Most gyms have everything, most homes don't: start from there and let people correct it.
  const preset = (access: GymAccess) => {
    const all = EQUIPMENT.map((option) => option.value);
    const { equipment } = getValues();
    if (access !== "home" && equipment.length === 0) setValue("equipment", all, { shouldDirty: true });
    if (access === "home" && equipment.length === all.length) setValue("equipment", [], { shouldDirty: true });
  };
  return (
    <div className="grid gap-8">
      <Choice name="gym_access" legend="Where do you train?" options={GYM_ACCESS} onPick={preset} />
      <Choice
        name="equipment"
        legend="What can you use there?"
        hint="At home without equipment? Leave this empty and you'll get bodyweight exercises."
        options={EQUIPMENT}
        multiple
      />
    </div>
  );
}
