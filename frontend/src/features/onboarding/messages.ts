import { messages, plural } from "@/i18n";

export const onboardingText = messages(
  { documentTitle: "Set up your plan | Fiveplate", signOut: "Sign out" },
  { documentTitle: "Prepara il tuo piano | Fiveplate", signOut: "Esci" },
);

export const stepText = messages(
  {
    about: "This sets safe starting points. Only you can see it.",
    goals: "Pick what matters to you, not what sounds impressive.",
    gym: "You'll only get exercises you can actually do there.",
    schedule: "Choose what you can keep up in a busy week.",
    food: "What you list here is kept out of your meal plan.",
    kitchen: "Time, budget and what you already have.",
  },
  {
    about: "Serve a partire da livelli sicuri. Puoi vederlo solo tu.",
    goals: "Scegli ciò che conta per te, non ciò che fa scena.",
    gym: "Riceverai solo esercizi che lì puoi davvero fare.",
    schedule: "Scegli un ritmo che reggi anche in una settimana piena.",
    food: "Quello che indichi qui resta fuori dal tuo piano pasti.",
    kitchen: "Tempo, budget e quello che hai già.",
  },
);

export const wizardText = messages(
  {
    step: (current: number, total: number) => `Step ${current} of ${total}`,
    reviewTitle: "Ready to load the bar?",
    reviewIntro: "Check your answers. You can change all of them later in your profile.",
    back: "Back",
    building: "Building your plan…",
    next: "Continue",
    start: "Start my 20 weeks",
  },
  {
    step: (current, total) => `Passo ${current} di ${total}`,
    reviewTitle: "Si carica il bilanciere?",
    reviewIntro: "Controlla le risposte. Potrai cambiarle tutte più tardi nel tuo profilo.",
    back: "Indietro",
    building: "Stiamo creando il tuo piano…",
    next: "Continua",
    start: "Inizia le mie 20 settimane",
  },
);

export const reviewText = messages(
  {
    about: (name: string, born: string, height: string) => `${name}, born ${born}, ${height} cm`,
    noEquipment: "No equipment",
    usualEquipment: "All the usual equipment",
    schedule: (days: string, length: string) => `${days}, ${length} each`,
    leavesOut: (diet: string, foods: string) => `${diet}. Leaves out: ${foods}`,
    nothing: "nothing",
    kitchen: (time: string, servings: number) => `Up to ${time} on weekdays, for ${plural(servings, "person", "people")}`,
    change: "Change",
    changeSection: (title: string) => `Change ${title.toLowerCase()}`,
    startLegend: "When do you want to start?",
    thisWeek: "This week",
    thisWeekHint: "Join in with the training days that are left",
    nextMonday: "Next Monday",
    nextMondayHint: (date: string) => `${date}, with time to shop first`,
  },
  {
    about: (name, born, height) => `${name}, data di nascita ${born}, ${height} cm`,
    noEquipment: "Nessun attrezzo",
    usualEquipment: "Tutti i soliti attrezzi",
    schedule: (days, length) => `${days}, ${length} ad allenamento`,
    leavesOut: (diet, foods) => `${diet}. Esclusi: ${foods}`,
    nothing: "niente",
    kitchen: (time, servings) => `Fino a ${time} nei giorni feriali, per ${plural(servings, "persona", "persone")}`,
    change: "Modifica",
    changeSection: (title) => `Modifica la sezione «${title}»`,
    startLegend: "Quando vuoi iniziare?",
    thisWeek: "Questa settimana",
    thisWeekHint: "Parti con i giorni di allenamento rimasti",
    nextMonday: "Lunedì prossimo",
    nextMondayHint: (date) => `${date}, con il tempo di fare la spesa prima`,
  },
);
