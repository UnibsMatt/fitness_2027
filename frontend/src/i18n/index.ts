/**
 * Two languages without a library. The language is read once when the app loads, and changing it reloads the page,
 * so module-level texts (options, form rules, menus) need no special care.
 *
 *   const t = messages({ save: "Save", days: (n: number) => plural(n, "day", "days") },
 *                      { save: "Salva", days: (n) => plural(n, "giorno", "giorni") });
 *
 * A missing Italian text is a type error.
 */
export const LOCALES = ["en", "it"] as const;
export type Locale = (typeof LOCALES)[number];

const STORAGE_KEY = "fiveplate-locale";
/** Set when a visitor picks a language before signing in: it then wins over the one saved in the account. */
const PENDING_KEY = "fiveplate-locale-pending";

const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

function detect(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage can be blocked; fall back to the browser's language.
  }
  return navigator.language.toLowerCase().startsWith("it") ? "it" : "en";
}

export const locale: Locale = detect();
/** For dates and numbers. */
export const intlLocale = locale === "it" ? "it-IT" : "en-GB";
document.documentElement.lang = locale;

type Translated<T> = {
  [K in keyof T]: T[K] extends string ? string : T[K] extends (...args: never[]) => unknown ? T[K] : Translated<T[K]>;
};

export function messages<const T extends object>(en: T, it: NoInfer<Translated<T>>): Translated<T> {
  return locale === "it" ? it : (en as Translated<T>);
}

/** "1 day", "3 days". English and Italian agree on which numbers take the singular. */
export function plural(count: number, one: string, many: string): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`;
}

export function formatNumber(value: number, maximumFractionDigits = 2): string {
  return value.toLocaleString(intlLocale, { maximumFractionDigits });
}

/** Remembers the language on this device and reloads in it. Returns false when nothing could be saved. */
export function switchLocale(next: Locale, { pending = false } = {}): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, next);
    if (pending) localStorage.setItem(PENDING_KEY, "1");
    else localStorage.removeItem(PENDING_KEY);
  } catch {
    return false; // reloading would lose the choice, or loop
  }
  if (next !== locale) window.location.reload();
  return true;
}

export function hasPendingLocale(): boolean {
  try {
    return localStorage.getItem(PENDING_KEY) !== null;
  } catch {
    return false;
  }
}
