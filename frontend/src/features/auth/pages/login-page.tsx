import { Link, useLocation } from "react-router";
import { AuthShell } from "../components/auth-shell";
import { CredentialsForm } from "../components/credentials-form";
import { useLogin } from "../hooks";

export function LoginPage() {
  const login = useLogin();
  const { state } = useLocation(); // keep where the visitor was heading
  return (
    <AuthShell
      title="Pick up where you left off"
      footer={<>New here? <Link to="/register" state={state} className="font-semibold text-foreground underline underline-offset-4">Create an account</Link></>}
    >
      <CredentialsForm mode="login" submitLabel="Sign in" pending={login.isPending} error={login.error} onSubmit={(values) => login.mutate(values)}>
        <Link to="/forgot-password" className="inline-flex min-h-11 items-center underline underline-offset-4">Forgot your password?</Link>
      </CredentialsForm>
    </AuthShell>
  );
}
