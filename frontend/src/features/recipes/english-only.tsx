import type { ReactNode } from "react";

import { locale } from "@/i18n";
import type { RecipeSummary } from "@/types/api";

import { recipesText } from "./messages";

/** TheMealDB recipes only exist in English: marked as such for screen readers when the app is in Italian. */
export const recipeLang = (source: RecipeSummary["source"] | undefined) =>
  locale === "it" && source === "themealdb" ? "en" : undefined;

export function EnglishOnlyNote({ source }: { source: RecipeSummary["source"] }) {
  if (!recipeLang(source)) return null;
  return <p className="mt-2 text-sm text-muted-foreground">{recipesText.englishOnly}</p>;
}

/** `Page` takes its title as plain text, so the language is set on the heading it draws. */
export function TitleLang({ lang, children }: { lang: string | undefined; children: ReactNode }) {
  const mark = (node: HTMLDivElement | null) => {
    const heading = node?.querySelector("h1");
    if (lang) heading?.setAttribute("lang", lang);
    else heading?.removeAttribute("lang");
  };
  return <div ref={mark}>{children}</div>;
}
