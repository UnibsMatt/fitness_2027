import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link } from "react-router";
import { FormField } from "@/components/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthShell } from "../components/auth-shell";
import { FormError } from "../components/form-error";
import { useRequestReset } from "../hooks";
import { forgotSchema } from "../schemas";
import { authText, resetText as t } from "../messages";

export function ForgotPasswordPage() {
  const request = useRequestReset();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  const back = <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">{t.back}</Link>;

  if (request.isSuccess) {
    return (
      <AuthShell title={t.checkTitle} footer={back}>
        <p role="status">{t.checkBody(request.variables.email)}</p>
      </AuthShell>
    );
  }
  return (
    <AuthShell title={t.forgotTitle} intro={t.forgotIntro} footer={back}>
      <form noValidate onSubmit={handleSubmit((values) => request.mutate(values))} className="space-y-5">
        <FormError error={request.error} />
        <FormField label={authText.email} error={formState.errors.email?.message}>
          {(control) => <Input {...control} {...register("email")} type="email" autoComplete="email" />}
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={request.isPending}>{request.isPending ? t.sending : t.send}</Button>
      </form>
    </AuthShell>
  );
}
