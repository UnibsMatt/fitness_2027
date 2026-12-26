import { messages } from "@/i18n";

export const notFoundText = messages(
  { title: "Page not found", heading: "Nothing racked here", body: "The address may be mistyped, or the page has moved.", today: "Go to today" },
  {
    title: "Pagina non trovata",
    heading: "Qui non c'è niente sul rack",
    body: "L'indirizzo potrebbe essere sbagliato, oppure la pagina è stata spostata.",
    today: "Vai a oggi",
  },
);

export const routeErrorText = messages(
  {
    heading: "This page dropped the bar",
    body: "Your saved data is safe. Reload the page; if that doesn't help, go back to today and try again later.",
    reload: "Reload",
    today: "Go to today",
  },
  {
    heading: "Questa pagina ha fatto cadere il bilanciere",
    body: "I dati salvati sono al sicuro. Ricarica la pagina; se non basta, torna a oggi e riprova più tardi.",
    reload: "Ricarica",
    today: "Vai a oggi",
  },
);
