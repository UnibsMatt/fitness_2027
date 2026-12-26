import { useEffect } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { SESSION_LENGTHS, sessionLimits, type ProfileForm } from "./schema";

/**
 * Keeps the session length allowed when another answer changes its limits, or when a saved one is already outside them.
 * Lives with the form, not the schedule questions, because those answers can be on another step.
 */
export function useAllowedSession({ control, setValue }: UseFormReturn<ProfileForm>) {
  const [date_of_birth, needs_professional_review, gym_access, minutes] = useWatch({
    control,
    name: ["date_of_birth", "needs_professional_review", "gym_access", "session_minutes"],
  });
  const { min, max } = sessionLimits({ date_of_birth, needs_professional_review, gym_access });
  useEffect(() => {
    const allowed = SESSION_LENGTHS.filter((length) => length >= min && length <= max);
    const nearest = allowed.reduce((best, length) => (Math.abs(length - minutes) < Math.abs(best - minutes) ? length : best), allowed[0]!);
    if (nearest !== minutes) setValue("session_minutes", nearest, { shouldDirty: true });
  }, [minutes, min, max, setValue]);
}
