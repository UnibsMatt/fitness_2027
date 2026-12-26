import { zodResolver } from "@hookform/resolvers/zod";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { FormField } from "@/components/form-field";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Credentials } from "../api";
import { loginSchema, registerSchema } from "../schemas";
import { FormError } from "./form-error";

interface CredentialsFormProps {
  mode: "login" | "register";
  submitLabel: string;
  pending: boolean;
  error: Error | null;
  onSubmit: (values: Credentials) => void;
  children?: ReactNode;
}

export function CredentialsForm({ mode, submitLabel, pending, error, onSubmit, children }: CredentialsFormProps) {
  const isNew = mode === "register";
  const { register, handleSubmit, formState } = useForm<Credentials>({
    resolver: zodResolver(isNew ? registerSchema : loginSchema),
    defaultValues: { email: "", password: "" },
  });
  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <FormError error={error} />
      <FormField label="Email" error={formState.errors.email?.message}>
        {(control) => <Input {...control} {...register("email")} type="email" autoComplete="email" inputMode="email" />}
      </FormField>
      <FormField
        label="Password"
        hint={isNew ? "At least 10 characters. A few random words work well." : undefined}
        error={formState.errors.password?.message}
      >
        {(control) => <PasswordInput {...control} {...register("password")} autoComplete={isNew ? "new-password" : "current-password"} />}
      </FormField>
      {children}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "One moment…" : submitLabel}</Button>
    </form>
  );
}
