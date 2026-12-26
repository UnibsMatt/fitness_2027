import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useSearchParams } from "react-router";
import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { AuthShell } from "../components/auth-shell";
import { FormError } from "../components/form-error";
import { useConfirmReset } from "../hooks";
import { resetSchema } from "../schemas";
import { authText, resetText as t } from "../messages";

export function ResetPasswordPage() {
  const token = useSearchParams()[0].get("token");
  const reset = useConfirmReset();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", repeat: "" },
  });

  if (!token) {
    return (
      <AuthShell title={t.incompleteTitle} intro={t.incompleteIntro}>
        <Button asChild><Link to="/forgot-password">{t.newLink}</Link></Button>
      </AuthShell>
    );
  }
  if (reset.isSuccess) {
    return (
      <AuthShell title={t.changedTitle} intro={t.changedIntro}>
        <Button asChild size="lg"><Link to="/login">{authText.signIn}</Link></Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      title={t.chooseTitle}
      footer={<Link to="/forgot-password" className="font-semibold text-foreground underline underline-offset-4">{t.newLink}</Link>}
    >
      <form noValidate onSubmit={handleSubmit(({ password }) => reset.mutate({ token, password }))} className="space-y-5">
        <FormError error={reset.error} />
        <FormField label={t.newPassword} hint={t.newPasswordHint} error={formState.errors.password?.message}>
          {(control) => <PasswordInput {...control} {...register("password")} autoComplete="new-password" />}
        </FormField>
        <FormField label={t.repeat} error={formState.errors.repeat?.message}>
          {(control) => <PasswordInput {...control} {...register("repeat")} autoComplete="new-password" />}
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={reset.isPending}>{reset.isPending ? t.saving : t.save}</Button>
      </form>
    </AuthShell>
  );
}
