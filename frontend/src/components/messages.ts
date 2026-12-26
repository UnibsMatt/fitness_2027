import { messages, plural } from "@/i18n";

export const languageText = messages({ language: "Language" }, { language: "Lingua" });

export const navText = messages(
  {
    plan: "Plan", food: "Food", you: "You", today: "Today", challenge: "Challenge", training: "Training", progress: "Progress",
    meals: "Meals", recipes: "Recipes", prep: "Sunday prep", shopping: "Shopping", review: "Weekly review", profile: "Profile",
    settings: "Settings", main: "Main", more: "More", otherPages: "Other pages",
  },
  {
    plan: "Piano", food: "Cibo", you: "Tu", today: "Oggi", challenge: "Percorso", training: "Allenamento", progress: "Progressi",
    meals: "Pasti", recipes: "Ricette", prep: "Preparazione della domenica", shopping: "Spesa", review: "Revisione settimanale",
    profile: "Profilo", settings: "Impostazioni", main: "Principale", more: "Altro", otherPages: "Altre pagine",
  },
);

export const layoutText = messages(
  {
    skip: "Skip to content",
    home: "Fiveplate, today",
    offline: "You're offline. What you see may be out of date. Keep this page open and your changes are sent when you're back.",
    loading: "Loading",
    loadFailed: "Something went wrong while loading this. Please try again.",
    didNotLoad: "This didn't load",
    tryAgain: "Try again",
  },
  {
    skip: "Vai al contenuto",
    home: "Fiveplate, oggi",
    offline: "Sei offline. Quello che vedi potrebbe non essere aggiornato. Tieni aperta questa pagina: le modifiche verranno inviate quando torni online.",
    loading: "Caricamento",
    loadFailed: "Qualcosa è andato storto durante il caricamento. Riprova.",
    didNotLoad: "Caricamento non riuscito",
    tryAgain: "Riprova",
  },
);

export const notificationText = messages(
  {
    title: "Notifications",
    titleUnread: (n: number) => `Notifications, ${n} unread`,
    markAll: "Mark all read",
    failed: "Your notifications didn't load.",
    empty: "Nothing yet. Reminders for training, meals and reviews show up here.",
    unread: "(unread)",
  },
  {
    title: "Notifiche",
    titleUnread: (n) => `Notifiche, ${plural(n, "non letta", "non lette")}`,
    markAll: "Segna tutte come lette",
    failed: "Non è stato possibile caricare le notifiche.",
    empty: "Ancora niente. Qui compaiono i promemoria di allenamenti, pasti e revisioni.",
    unread: "(non letta)",
  },
);

export const controlText = messages(
  { close: "Close", showPassword: "Show password", hidePassword: "Hide password" },
  { close: "Chiudi", showPassword: "Mostra password", hidePassword: "Nascondi password" },
);

export const appText = messages(
  { description: "Five months, five meals a day. A 20-week training and food plan built around you." },
  { description: "Cinque mesi, cinque pasti al giorno. Un piano di allenamento e alimentazione di 20 settimane costruito su di te." },
);
