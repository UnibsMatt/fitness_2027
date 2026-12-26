import { Link } from "react-router";
import { AuthShell } from "../components/auth-shell";
import { CredentialsForm } from "../components/credentials-form";
import { useRegister } from "../hooks";
import { authText, registerText as t } from "../messages";

export function RegisterPage() {
  const signUp = useRegister();
  return (
    <AuthShell
      title={t.title}
      intro={t.intro}
      footer={<>{t.haveAccount} <Link to="/login" className="font-semibold text-foreground underline underline-offset-4">{authText.signIn}</Link></>}
    >
      <CredentialsForm mode="register" submitLabel={t.submit} pending={signUp.isPending} error={signUp.error} onSubmit={(values) => signUp.mutate(values)} />
    </AuthShell>
  );
}
