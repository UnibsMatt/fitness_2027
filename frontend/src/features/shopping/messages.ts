import { messages } from "@/i18n";

export const shoppingText = messages(
  {
    addItem: {
      title: "Add something else",
      item: "Item",
      placeholder: "Coffee",
      note: "Amount or note (optional)",
      section: "Section",
      adding: "Adding…",
      add: "Add item",
    },
    list: {
      ticked: (done: number, total: number) => `${done} of ${total} items ticked`,
      nothing: "Nothing to buy",
      allDone: "All in the basket",
      left: (left: number, total: number) => `${left} of ${total} left to find`,
      hideTicked: "Hide ticked",
      emptyTitle: "The list is empty",
      emptyBody: "Your planned meals need nothing. Add your own items below.",
      pantryTitle: "Probably at home",
      pantryHint: "From your pantry list. Tick them once you've checked there is enough.",
    },
    row: { remove: (name: string) => `Remove ${name}` },
    page: {
      title: "Shopping list",
      description: "Everything your planned meals need, by section.",
      noneTitle: "No list for this week",
      noneBody: "The list is made from your meals. Plan the week and it fills itself.",
      goToMeals: "Go to meals",
    },
    toasts: {
      tickFailed: "That tick was not saved. Try again.",
      addFailed: "The item was not added. Try again.",
      removeFailed: "The item was not removed. Try again.",
    },
  },
  {
    addItem: {
      title: "Aggiungi altro",
      item: "Articolo",
      placeholder: "Caffè",
      note: "Quantità o nota (facoltativo)",
      section: "Reparto",
      adding: "Aggiunta in corso…",
      add: "Aggiungi articolo",
    },
    list: {
      ticked: (done, total) => `${done} di ${total} ${total === 1 ? "articolo spuntato" : "articoli spuntati"}`,
      nothing: "Niente da comprare",
      allDone: "Tutto nel carrello",
      left: (left, total) => `${left === 1 ? "Ne manca" : "Ne mancano"} ${left} su ${total}`,
      hideTicked: "Nascondi quelli spuntati",
      emptyTitle: "La lista è vuota",
      emptyBody: "Per i pasti pianificati non serve niente. Aggiungi qui sotto i tuoi articoli.",
      pantryTitle: "Probabilmente già in casa",
      pantryHint: "Dalla tua dispensa. Spuntali dopo aver controllato che ce ne sia abbastanza.",
    },
    row: { remove: (name) => `Rimuovi ${name}` },
    page: {
      title: "Lista della spesa",
      description: "Tutto ciò che serve per i pasti pianificati, per reparto.",
      noneTitle: "Nessuna lista per questa settimana",
      noneBody: "La lista nasce dai tuoi pasti. Pianifica la settimana e si riempie da sola.",
      goToMeals: "Vai ai pasti",
    },
    toasts: {
      tickFailed: "La spunta non è stata salvata. Riprova.",
      addFailed: "L'articolo non è stato aggiunto. Riprova.",
      removeFailed: "L'articolo non è stato rimosso. Riprova.",
    },
  },
);
