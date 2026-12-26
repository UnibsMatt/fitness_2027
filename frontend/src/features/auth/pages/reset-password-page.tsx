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

export function ResetPasswordPage() {
  const token = useSearchParams()[0].get("token");
  const reset = useConfirmReset();
  const { register, handleSubmit, formState } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", repeat: "" },
  });

  if (!token) {
    return (
      <AuthShell title="This link is incomplete" intro="Open the link from the email again, or ask for a new one.">
        <Button asChild><Link to="/forgot-password">Get a new link</Link></Button>
      </AuthShell>
    );
  }
  if (reset.isSuccess) {
    return (
      <AuthShell title="Password changed" intro="Sign in with your new password.">
        <Button asChild size="lg"><Link to="/login">Sign in</Link></Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      title="Choose a new password"
      footer={<Link to="/forgot-password" className="font-semibold text-foreground underline underline-offset-4">Get a new link</Link>}
    >
      <form noValidate onSubmit={handleSubmit(({ password }) => reset.mutate({ token, password }))} className="space-y-5">
        <FormError error={reset.error} />
        <FormField label="New password" hint="At least 10 characters." error={formState.errors.password?.message}>
          {(control) => <PasswordInput {...control} {...register("password")} autoComplete="new-password" />}
        </FormField>
        <FormField label="Repeat it" error={formState.errors.repeat?.message}>
          {(control) => <PasswordInput {...control} {...register("repeat")} autoComplete="new-password" />}
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={reset.isPending}>{reset.isPending ? "Saving…" : "Save password"}</Button>
      </form>
    </AuthShell>
  );
}
