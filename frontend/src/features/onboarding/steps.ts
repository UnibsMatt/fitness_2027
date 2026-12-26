import type { ComponentType } from "react";
import type { FieldPath } from "react-hook-form";
import type { ProfileForm } from "@/features/profile/schema";
import { AboutSection } from "@/features/profile/sections/about-section";
import { FoodSection } from "@/features/profile/sections/food-section";
import { GoalsSection } from "@/features/profile/sections/goals-section";
import { GymSection } from "@/features/profile/sections/gym-section";
import { KitchenSection } from "@/features/profile/sections/kitchen-section";
import { ScheduleSection } from "@/features/profile/sections/schedule-section";

export interface Step {
  title: string;
  intro: string;
  fields: FieldPath<ProfileForm>[];
  Section: ComponentType;
}

/** The questions, in order. The review step follows them. */
export const STEPS: Step[] = [
  {
    title: "About you",
    intro: "This sets safe starting points. Only you can see it.",
    fields: ["first_name", "date_of_birth", "guardian_confirmed", "sex", "height_cm", "weight_kg", "needs_professional_review"],
    Section: AboutSection,
  },
  { title: "Goals and experience", intro: "Pick what matters to you, not what sounds impressive.", fields: ["goals", "experience"], Section: GoalsSection },
  { title: "Gym and equipment", intro: "You'll only get exercises you can actually do there.", fields: ["gym_access", "equipment"], Section: GymSection },
  {
    title: "Schedule",
    intro: "Choose what you can keep up in a busy week.",
    fields: ["days_per_week", "training_weekdays", "session_minutes"],
    Section: ScheduleSection,
  },
  {
    title: "Food and allergies",
    intro: "What you list here is kept out of your meal plan.",
    fields: ["diet", "allergies", "exclusions", "exclusion_draft"],
    Section: FoodSection,
  },
  {
    title: "Kitchen",
    intro: "Time, budget and what you already have.",
    fields: ["max_prep_minutes", "servings", "portion_scale", "budget", "pantry"],
    Section: KitchenSection,
  },
];
