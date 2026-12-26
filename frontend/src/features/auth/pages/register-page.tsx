import { Link } from "react-router";
import { AuthShell } from "../components/auth-shell";
import { CredentialsForm } from "../components/credentials-form";
import { useRegister } from "../hooks";

export function RegisterPage() {
  const signUp = useRegister();
  return (
    <AuthShell
      title="Five months, one plan"
      intro="Training and five meals a day, planned for 20 weeks and adjusted to how you're doing. Create an account, then tell us about yourself."
      footer={<>Already have an account? <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">Sign in</Link></>}
    >
      <CredentialsForm mode="register" submitLabel="Create account" pending={signUp.isPending} error={signUp.error} onSubmit={(values) => signUp.mutate(values)} />
    </AuthShell>
  );
}
