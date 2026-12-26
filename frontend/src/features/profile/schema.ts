import { z } from "zod";
import type { Allergen, Equipment, Goal, Profile, ProfileInput } from "@/types/api";
import { todayIso } from "@/utils/format";

const MINIMUM_AGE = 14;
const ADULT_AGE = 18;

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

const dateOfBirth = z.string().superRefine((value, context) => {
  const age = ageFrom(value);
  const fail = (message: string) => context.addIssue({ code: "custom", message });
  if (age === null) fail("Enter your date of birth");
  else if (age < 0 || age > 110) fail("Check the year of your date of birth");
  else if (age < MINIMUM_AGE) fail("Fiveplate is for people aged 14 and over. Until then, sports with a coach and friends are a great way to get strong.");
});

const always = { when: () => true }; // check these even while later steps are still empty

export const profileSchema = z
  .object({
    first_name: z.string().trim().min(1, "Tell us what to call you").max(80, "Use at most 80 characters"),
    date_of_birth: dateOfBirth,
    sex: z.enum(["female", "male", "other"]).nullable(),
    height_cm: z.number("Enter your height in centimetres").min(100, "Enter a height between 100 and 250 cm").max(250, "Enter a height between 100 and 250 cm"),
    weight_kg: z.number("Enter a number, or leave this empty").min(30, "Enter a weight between 30 and 350 kg").max(350, "Enter a weight between 30 and 350 kg").nullable(),
    experience: z.enum(["beginner", "intermediate", "advanced"], "Choose the one closest to you"),
    goals: z.array(z.custom<Goal>()).min(1, "Choose at least one goal"),
    gym_access: z.enum(["full_gym", "home", "both"], "Choose where you train"),
    equipment: z.array(z.custom<Equipment>()),
    days_per_week: z.union([z.literal(3), z.literal(4), z.literal(5)]),
    training_weekdays: z.array(z.number()),
    session_minutes: z.union([z.literal(30), z.literal(45), z.literal(60), z.literal(75), z.literal(90)]),
    needs_professional_review: z.boolean(),
    guardian_confirmed: z.boolean(),
    diet: z.enum(["omnivore", "pescatarian", "vegetarian", "vegan"]),
    allergies: z.array(z.object({ allergen: z.custom<Allergen>(), kind: z.enum(["allergy", "intolerance"]) })),
    exclusions: z.array(z.string().min(2, "Use at least 2 letters for each food")).max(60, "You can leave out up to 60 foods"),
    exclusion_draft: z.string(), // typed but not added yet: it still counts
    budget: z.enum(["low", "medium", "high"]),
    max_prep_minutes: z.number().min(15).max(120),
    servings: z.number("Enter a number from 1 to 8").int("Enter a whole number").min(1, "At least 1").max(8, "At most 8"),
    portion_scale: z.union([z.literal(1), z.literal(1.25), z.literal(1.5)]),
    pantry: z.array(z.string()),
    timezone: z.string(),
  })
  .refine((values) => !isMinor(values.date_of_birth) || values.guardian_confirmed, {
    path: ["guardian_confirmed"],
    message: "Ask a parent or guardian to read this with you and agree first",
    ...always,
  })
  .refine((values) => values.training_weekdays?.length === values.days_per_week, {
    path: ["training_weekdays"],
    message: "Choose as many days as you want to train each week",
    ...always,
  });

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
    session_minutes: 60,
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
  const { age: _age, reminders: _reminders, policy: _policy, ...input } = profile;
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
