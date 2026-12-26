import type { ComponentType } from "react";
import type { FieldPath } from "react-hook-form";
import type { ProfileForm } from "@/features/profile/schema";
import { AboutSection } from "@/features/profile/sections/about-section";
import { FoodSection } from "@/features/profile/sections/food-section";
import { GoalsSection } from "@/features/profile/sections/goals-section";
import { GymSection } from "@/features/profile/sections/gym-section";
import { KitchenSection } from "@/features/profile/sections/kitchen-section";
import { ScheduleSection } from "@/features/profile/sections/schedule-section";
import { sectionText } from "@/features/profile/messages";
import { stepText } from "./messages";

export interface Step {
  title: string;
  intro: string;
  fields: FieldPath<ProfileForm>[];
  Section: ComponentType;
}

/** The questions, in order. The review step follows them. */
export const STEPS: Step[] = [
  {
    title: sectionText.about,
    intro: stepText.about,
    fields: ["first_name", "date_of_birth", "guardian_confirmed", "sex", "height_cm", "weight_kg", "needs_professional_review"],
    Section: AboutSection,
  },
  { title: sectionText.goals, intro: stepText.goals, fields: ["goals", "experience"], Section: GoalsSection },
  { title: sectionText.gym, intro: stepText.gym, fields: ["gym_access", "equipment"], Section: GymSection },
  {
    title: sectionText.schedule,
    intro: stepText.schedule,
    fields: ["days_per_week", "training_weekdays", "session_minutes"],
    Section: ScheduleSection,
  },
  {
    title: sectionText.food,
    intro: stepText.food,
    fields: ["diet", "allergies", "exclusions", "exclusion_draft"],
    Section: FoodSection,
  },
  {
    title: sectionText.kitchen,
    intro: stepText.kitchen,
    fields: ["max_prep_minutes", "servings", "portion_scale", "budget", "pantry"],
    Section: KitchenSection,
  },
];
