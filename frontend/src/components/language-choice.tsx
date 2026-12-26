import { Button } from "@/components/ui/button";
import { locale, LOCALES, type Locale } from "@/i18n";
import { cn } from "@/utils/cn";
import { languageText } from "./messages";

/** Each language is named in itself, so it can be found from either one. */
const NAMES: Record<Locale, string> = { en: "English", it: "Italiano" };

interface LanguageChoiceProps {
  onPick: (next: Locale) => void;
  disabled?: boolean;
  /** Small and quiet, for the pages before signing in. */
  compact?: boolean;
}

export function LanguageChoice({ onPick, disabled, compact }: LanguageChoiceProps) {
  return (
    <div role="group" aria-label={languageText.language} className={cn("flex flex-wrap", compact ? "gap-1" : "gap-2")}>
      {LOCALES.map((value) => {
        const current = value === locale;
        return (
          <Button
            key={value}
            lang={value}
            aria-pressed={current}
            disabled={disabled}
            variant={compact ? (current ? "secondary" : "ghost") : current ? "default" : "outline"}
            size={compact ? "sm" : "default"}
            className={compact ? "lg:min-h-11" : undefined}
            onClick={() => onPick(value)}
          >
            {NAMES[value]}
          </Button>
        );
      })}
    </div>
  );
}
