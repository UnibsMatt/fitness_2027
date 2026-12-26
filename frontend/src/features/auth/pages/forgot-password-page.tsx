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

export function ForgotPasswordPage() {
  const request = useRequestReset();
  const { register, handleSubmit, formState } = useForm({ resolver: zodResolver(forgotSchema), defaultValues: { email: "" } });
  const back = <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">Back to sign in</Link>;

  if (request.isSuccess) {
    return (
      <AuthShell title="Check your email" footer={back}>
        <p role="status">If {request.variables.email} has an account, a link to choose a new password is on its way. It can take a few minutes; look in spam too.</p>
      </AuthShell>
    );
  }
  return (
    <AuthShell title="Reset your password" intro="We'll email you a link to choose a new one." footer={back}>
      <form noValidate onSubmit={handleSubmit((values) => request.mutate(values))} className="space-y-5">
        <FormError error={request.error} />
        <FormField label="Email" error={formState.errors.email?.message}>
          {(control) => <Input {...control} {...register("email")} type="email" autoComplete="email" />}
        </FormField>
        <Button type="submit" size="lg" className="w-full" disabled={request.isPending}>{request.isPending ? "Sending…" : "Send the link"}</Button>
      </form>
    </AuthShell>
  );
}
