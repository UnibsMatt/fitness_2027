import { messages } from "@/i18n";

export const authText = messages(
  {
    email: "Email",
    password: "Password",
    passwordHint: "At least 10 characters. A few random words work well.",
    wait: "One moment…",
    signIn: "Sign in",
    stillSignedIn: (reason: string) => `You're still signed in. ${reason}`,
  },
  {
    email: "Email",
    password: "Password",
    passwordHint: "Almeno 10 caratteri. Qualche parola a caso funziona bene.",
    wait: "Un attimo…",
    signIn: "Accedi",
    stillSignedIn: (reason) => `La sessione è ancora aperta. ${reason}`,
  },
);

export const validationText = messages(
  {
    email: "Enter an email address, like name@example.com",
    tooShort: "Use at least 10 characters",
    tooLong: "Use at most 128 characters",
    enterPassword: "Enter your password",
    mismatch: "The two passwords don't match",
  },
  {
    email: "Inserisci un indirizzo email, per esempio nome@example.com",
    tooShort: "Usa almeno 10 caratteri",
    tooLong: "Usa al massimo 128 caratteri",
    enterPassword: "Inserisci la tua password",
    mismatch: "Le due password non coincidono",
  },
);

export const loginText = messages(
  { title: "Pick up where you left off", newHere: "New here?", createAccount: "Create an account", forgot: "Forgot your password?" },
  { title: "Riprendi da dove avevi lasciato", newHere: "Prima volta qui?", createAccount: "Crea un account", forgot: "Password dimenticata?" },
);

export const registerText = messages(
  {
    title: "Five months, one plan",
    intro: "Training and five meals a day, planned for 20 weeks and adjusted to how you're doing. Create an account, then tell us about yourself.",
    haveAccount: "Already have an account?",
    submit: "Create account",
  },
  {
    title: "Cinque mesi, un piano",
    intro: "Allenamento e cinque pasti al giorno, programmati per 20 settimane e adattati a come vai. Crea un account, poi raccontaci di te.",
    haveAccount: "Hai già un account?",
    submit: "Crea account",
  },
);

export const resetText = messages(
  {
    back: "Back to sign in",
    checkTitle: "Check your email",
    checkBody: (email: string) => `If ${email} has an account, a link to choose a new password is on its way. It can take a few minutes; look in spam too.`,
    forgotTitle: "Reset your password",
    forgotIntro: "We'll email you a link to choose a new one.",
    sending: "Sending…",
    send: "Send the link",
    incompleteTitle: "This link is incomplete",
    incompleteIntro: "Open the link from the email again, or ask for a new one.",
    newLink: "Get a new link",
    changedTitle: "Password changed",
    changedIntro: "Sign in with your new password.",
    chooseTitle: "Choose a new password",
    newPassword: "New password",
    newPasswordHint: "At least 10 characters.",
    repeat: "Repeat it",
    saving: "Saving…",
    save: "Save password",
  },
  {
    back: "Torna all'accesso",
    checkTitle: "Controlla la tua email",
    checkBody: (email) => `Se ${email} ha un account, sta arrivando un link per scegliere una nuova password. Può volerci qualche minuto; guarda anche nello spam.`,
    forgotTitle: "Reimposta la password",
    forgotIntro: "Ti mandiamo via email un link per sceglierne una nuova.",
    sending: "Invio in corso…",
    send: "Invia il link",
    incompleteTitle: "Questo link è incompleto",
    incompleteIntro: "Riapri il link dall'email, oppure chiedine uno nuovo.",
    newLink: "Richiedi un nuovo link",
    changedTitle: "Password cambiata",
    changedIntro: "Accedi con la nuova password.",
    chooseTitle: "Scegli una nuova password",
    newPassword: "Nuova password",
    newPasswordHint: "Almeno 10 caratteri.",
    repeat: "Ripetila",
    saving: "Salvataggio…",
    save: "Salva la password",
  },
);
