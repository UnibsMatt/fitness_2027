import { z } from "zod";
import type { Allergen, Equipment, Goal, GymAccess, Profile, ProfileInput } from "@/types/api";
import { todayIso } from "@/utils/format";
import { validationText as t } from "./messages";

const MINIMUM_AGE = 14;
const ADULT_AGE = 18;
const OLDER_ADULT_AGE = 65;
const MAXIMUM_AGE = 110;

/** Full years today, or null while the date is incomplete. */
export function ageFrom(birth: string | undefined): number | null {
  if (!birth || !/^\d{4}-\d{2}-\d{2}$/.test(birth)) return null;
  const today = todayIso();
  return Number(today.slice(0, 4)) - Number(birth.slice(0, 4)) - (today.slice(5) < birth.slice(5) ? 1 : 0);
}

export function isMinor(birth: string | undefined): boolean {
  const age = ageFrom(birth);
  return age !== null && age < ADULT_AGE;
}

export const SESSION_LENGTHS = [30, 45, 60, 75, 90, 105, 120] as const;

/** The same rules as the backend (services/safety.py, policy_for): a gym visit is a full session unless age or health says less. */
export function sessionLimits(answers: { date_of_birth?: string; needs_professional_review?: boolean; gym_access?: GymAccess }) {
  const age = ageFrom(answers.date_of_birth);
  // A year that is still being typed (age in the hundreds) says nothing about the person.
  const byAge = age !== null && age <= MAXIMUM_AGE && (age < ADULT_AGE || age >= OLDER_ADULT_AGE);
  const cautious = byAge || Boolean(answers.needs_professional_review);
  return { min: cautious || answers.gym_access === "home" ? 30 : 90, max: cautious ? 90 : 120 };
}

const dateOfBirth = z.string().superRefine((value, context) => {
  const age = ageFrom(value);
  const fail = (message: string) => context.addIssue({ code: "custom", message });
  if (age === null) fail(t.birth);
  else if (age < 0 || age > MAXIMUM_AGE) fail(t.birthYear);
  else if (age < MINIMUM_AGE) fail(t.tooYoung);
});

const always = { when: () => true }; // check these even while later steps are still empty

export const profileSchema = z
  .object({
    first_name: z.string().trim().min(1, t.name).max(80, t.nameLength),
    date_of_birth: dateOfBirth,
    sex: z.enum(["female", "male", "other"]).nullable(),
    height_cm: z.number(t.height).min(100, t.heightRange).max(250, t.heightRange),
    weight_kg: z.number(t.weight).min(30, t.weightRange).max(350, t.weightRange).nullable(),
    experience: z.enum(["beginner", "intermediate", "advanced"], t.experience),
    goals: z.array(z.custom<Goal>()).min(1, t.goals),
    gym_access: z.enum(["full_gym", "home", "both"], t.gym),
    equipment: z.array(z.custom<Equipment>()),
    days_per_week: z.union([z.literal(3), z.literal(4), z.literal(5)]),
    training_weekdays: z.array(z.number()),
    session_minutes: z.literal(SESSION_LENGTHS),
    needs_professional_review: z.boolean(),
    guardian_confirmed: z.boolean(),
    diet: z.enum(["omnivore", "pescatarian", "vegetarian", "vegan"]),
    allergies: z.array(z.object({ allergen: z.custom<Allergen>(), kind: z.enum(["allergy", "intolerance"]) })),
    exclusions: z.array(z.string().min(2, t.foodLength)).max(60, t.foodCount),
    exclusion_draft: z.string(), // typed but not added yet: it still counts
    budget: z.enum(["low", "medium", "high"]),
    max_prep_minutes: z.number().min(15).max(120),
    servings: z.number(t.servings).int(t.wholeNumber).min(1, t.servingsMin).max(8, t.servingsMax),
    portion_scale: z.union([z.literal(1), z.literal(1.25), z.literal(1.5)]),
    pantry: z.array(z.string()),
    timezone: z.string(),
  })
  .refine((values) => !isMinor(values.date_of_birth) || values.guardian_confirmed, {
    path: ["guardian_confirmed"],
    message: t.guardian,
    ...always,
  })
  .refine((values) => values.training_weekdays?.length === values.days_per_week, {
    path: ["training_weekdays"],
    message: t.days,
    ...always,
  })
  .refine(
    (values) => {
      const { min, max } = sessionLimits(values);
      return values.session_minutes >= min && values.session_minutes <= max;
    },
    { path: ["session_minutes"], message: t.session, ...always },
  );

export type ProfileForm = z.infer<typeof profileSchema>;

/** Experience, place and height start empty on purpose, so nobody is given a plan they didn't choose. */
export function emptyProfile(): Partial<ProfileForm> {
  return {
    first_name: "",
    date_of_birth: "",
    sex: null,
    weight_kg: null,
    goals: [],
    equipment: [],
    days_per_week: 3,
    training_weekdays: [0, 2, 4],
    session_minutes: 90,
    needs_professional_review: false,
    guardian_confirmed: false,
    diet: "omnivore",
    allergies: [],
    exclusions: [],
    exclusion_draft: "",
    budget: "medium",
    max_prep_minutes: 45,
    servings: 1,
    portion_scale: 1,
    pantry: ["olive_oil", "salt", "black_pepper"],
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

export function toForm(profile: Profile): ProfileForm {
  const { age, reminders, policy, ...input } = profile;
  return { ...input, exclusion_draft: "" };
}

export function toInput({ exclusion_draft, ...values }: ProfileForm): ProfileInput {
  const draft = exclusion_draft.trim().toLowerCase();
  const minor = isMinor(values.date_of_birth);
  return {
    ...values,
    exclusions: draft && !values.exclusions.includes(draft) ? [...values.exclusions, draft] : values.exclusions,
    weight_kg: minor ? null : values.weight_kg,
    guardian_confirmed: minor && values.guardian_confirmed,
  };
}
