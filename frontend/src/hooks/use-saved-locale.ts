import { useEffect } from "react";
import { hasPendingLocale, locale, switchLocale } from "@/i18n";
import { api } from "@/services/client";
import type { User } from "@/types/api";

/** Keeps the app and the account in the same language, so notifications match what the user reads. */
export function useSavedLocale(user: User | null | undefined): void {
  const saved = user?.locale;
  useEffect(() => {
    if (saved === undefined) return;
    if (saved !== null && saved !== locale && !hasPendingLocale()) {
      switchLocale(saved);
    } else if (saved !== locale) {
      // Not worth an error message: the next visit tries again.
      api.put("/users/me/locale", { locale }).then(() => switchLocale(locale), () => {});
    } else if (hasPendingLocale()) {
      switchLocale(locale);
    }
  }, [saved]);
}
