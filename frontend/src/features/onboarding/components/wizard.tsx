import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { FormError } from "@/features/auth/components/form-error";
import { profileSchema, toInput, type ProfileForm } from "@/features/profile/schema";
import type { StartChoice } from "../api";
import { loadDraft, saveDraft } from "../draft";
import { useFinishOnboarding } from "../hooks";
import { STEPS } from "../steps";
import { ReviewStep } from "./review-step";
import { StepPlates } from "./step-plates";

export function Wizard({ userId }: { userId: string }) {
  const [draft] = useState(() => loadDraft(userId));
  const [step, setStep] = useState(draft.step);
  const [start, setStart] = useState<StartChoice>("this_week");
  const form = useForm<ProfileForm>({ resolver: zodResolver(profileSchema), defaultValues: draft.values, mode: "onTouched" });
  const finish = useFinishOnboarding(userId);
  const heading = useRef<HTMLHeadingElement>(null);
  const current = STEPS[step];

  useEffect(() => {
    const save = () => saveDraft(userId, { step, values: form.getValues() });
    save();
    return form.subscribe({ formState: { values: true }, callback: save });
  }, [form, step, userId]);

  const goTo = (next: number) => {
    setStep(next);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => heading.current?.focus());
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (current) {
      if (await form.trigger(current.fields, { shouldFocus: true })) goTo(step + 1);
      return;
    }
    await form.handleSubmit(
      (values) => finish.mutate({ profile: toInput(values), start }),
      (errors) => goTo(Math.max(0, STEPS.findIndex(({ fields }) => fields.some((field) => field in errors)))),
    )();
  };

  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={(event) => void submit(event)}>
        <StepPlates current={step} total={STEPS.length + 1} />
        <h1 ref={heading} tabIndex={-1} className="mt-5 text-3xl outline-none sm:text-4xl">{current?.title ?? "Ready to load the bar?"}</h1>
        <p className="mt-2 mb-8 text-muted-foreground">{current?.intro ?? "Check your answers. You can change all of them later in your profile."}</p>
        {current ? <current.Section /> : <ReviewStep start={start} onStart={setStart} onEdit={goTo} />}
        <div className="mt-10 space-y-4">
          <FormError error={finish.error} />
          <div className="flex justify-between gap-3">
            {step > 0 ? <Button variant="ghost" size="lg" onClick={() => goTo(step - 1)} disabled={finish.isPending}>Back</Button> : <span />}
            <Button type="submit" size="lg" disabled={finish.isPending}>
              {finish.isPending ? "Building your plan…" : current ? "Continue" : "Start my 20 weeks"}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
