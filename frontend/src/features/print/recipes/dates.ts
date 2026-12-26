import { intlLocale } from "@/i18n";

function named(iso: string, options: Intl.DateTimeFormatOptions): string {
  const [year = 1970, month = 1, day = 1] = iso.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(intlLocale, options);
}

/** "4 January" */
export const dayAndMonth = (iso: string) => named(iso, { day: "numeric", month: "long" });
/** "Monday" */
export const weekdayName = (iso: string) => named(iso, { weekday: "long" });
