import { LanguageChoice } from "@/components/language-choice";
import { locale } from "@/i18n";
import { useSaveLocale } from "../hooks";

export function LanguageSetting() {
  const save = useSaveLocale();
  return <LanguageChoice disabled={save.isPending} onPick={(next) => next !== locale && save.mutate(next)} />;
}
