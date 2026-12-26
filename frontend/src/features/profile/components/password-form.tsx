import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { FormError } from "@/features/auth/components/form-error";
import { newPassword } from "@/features/auth/schemas";
import { useChangePassword } from "../hooks";

const schema = z.object({ current_password: z.string().min(1, "Enter your current password"), new_password: newPassword });

export function PasswordForm() {
  const change = useChangePassword();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { current_password: "", new_password: "" },
  });
  const submit = handleSubmit((values) =>
    change.mutate(values, {
      onSuccess: () => {
        reset();
        toast.success("Password changed.");
      },
    }),
  );
  return (
    <form noValidate onSubmit={(event) => void submit(event)} className="max-w-sm space-y-5">
      <FormError error={change.error} />
      <FormField label="Current password" error={errors.current_password?.message}>
        {(field) => <PasswordInput {...field} {...register("current_password")} autoComplete="current-password" />}
      </FormField>
      <FormField label="New password" hint="At least 10 characters." error={errors.new_password?.message}>
        {(field) => <PasswordInput {...field} {...register("new_password")} autoComplete="new-password" />}
      </FormField>
      <Button type="submit" variant="outline" disabled={change.isPending}>{change.isPending ? "Saving…" : "Change password"}</Button>
    </form>
  );
}
