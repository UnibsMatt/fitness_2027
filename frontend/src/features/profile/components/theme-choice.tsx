import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/hooks/use-theme";
import { settingsText as t } from "../messages";

const THEMES = [
  { value: "dark", label: t.dark, Icon: Moon },
  { value: "light", label: t.light, Icon: Sun },
] as const;

export function ThemeChoice() {
  const { theme, setTheme } = useTheme();
  return (
    <div role="group" aria-label={t.theme} className="flex flex-wrap gap-2">
      {THEMES.map(({ value, label, Icon }) => (
        <Button key={value} variant={theme === value ? "default" : "outline"} aria-pressed={theme === value} onClick={() => setTheme(value)}>
          <Icon aria-hidden />
          {label}
        </Button>
      ))}
    </div>
  );
}
