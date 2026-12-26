import { Link, useLocation } from "react-router";
import { AuthShell } from "../components/auth-shell";
import { CredentialsForm } from "../components/credentials-form";
import { useLogin } from "../hooks";
import { authText, loginText as t } from "../messages";

export function LoginPage() {
  const login = useLogin();
  const { state } = useLocation(); // keep where the visitor was heading
  return (
    <AuthShell
      title={t.title}
      footer={<>{t.newHere} <Link to="/register" state={state} className="font-semibold text-foreground underline underline-offset-4">{t.createAccount}</Link></>}
    >
      <CredentialsForm mode="login" submitLabel={authText.signIn} pending={login.isPending} error={login.error} onSubmit={(values) => login.mutate(values)}>
        <Link to="/forgot-password" className="inline-flex min-h-11 items-center underline underline-offset-4">{t.forgot}</Link>
      </CredentialsForm>
    </AuthShell>
  );
}
