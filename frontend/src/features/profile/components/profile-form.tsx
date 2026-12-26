import { zodResolver } from "@hookform/resolvers/zod";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError } from "@/features/auth/components/form-error";
import type { Profile } from "@/types/api";
import { useSaveProfile } from "../hooks";
import { profileSchema, toForm, toInput, type ProfileForm as Values } from "../schema";
import { AboutSection } from "../sections/about-section";
import { FoodSection } from "../sections/food-section";
import { GoalsSection } from "../sections/goals-section";
import { GymSection } from "../sections/gym-section";
import { KitchenSection } from "../sections/kitchen-section";
import { ScheduleSection } from "../sections/schedule-section";
import { SettingsSection } from "./settings-section";
import { TimezoneField } from "./timezone-field";
import { profileText as t, sectionText } from "../messages";
import { useAllowedSession } from "../use-allowed-session";

const SECTIONS = [
  { title: sectionText.about, Section: AboutSection },
  { title: sectionText.goals, Section: GoalsSection },
  { title: sectionText.gym, Section: GymSection },
  { title: sectionText.schedule, Section: ScheduleSection },
  { title: sectionText.food, Section: FoodSection },
  { title: sectionText.kitchen, Section: KitchenSection },
  { title: sectionText.timezone, Section: TimezoneField },
];

export function ProfileForm({ profile }: { profile: Profile }) {
  const save = useSaveProfile();
  const form = useForm<Values>({ resolver: zodResolver(profileSchema), defaultValues: toForm(profile) });
  const { isDirty, errors } = form.formState;
  useAllowedSession(form);
  const hasErrors = Object.keys(errors).length > 0;
  const submit = form.handleSubmit((values) => save.mutate(toInput(values), { onSuccess: (saved) => form.reset(toForm(saved)) }));

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => void submit(event)}>
        <div className="divide-y border-y">
          {SECTIONS.map(({ title, Section }) => <SettingsSection key={title} title={title}><Section /></SettingsSection>)}
        </div>
        <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-10 mt-6 space-y-3 rounded-card border bg-background p-4 lg:bottom-4">
          <FormError error={save.error} />
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <Button type="submit" disabled={!isDirty || save.isPending}>{save.isPending ? t.saving : t.save}</Button>
            <p className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground" aria-live="polite">
              {hasErrors
                ? t.hasErrors
                : isDirty
                  ? t.dirty
                  : t.clean}
            </p>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
