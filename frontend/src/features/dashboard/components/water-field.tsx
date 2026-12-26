import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { logText as t } from "../messages";
import { formatNumber } from "@/i18n";

const GLASS = 250;
const MAX = 10_000;

/** One tap, one glass. No target: how much is right differs per person and day. */
export function WaterField({ value, onChange }: { value: number; onChange: (ml: number) => void }) {
  return (
    <div role="group" aria-label={t.water}>
      <p className="text-sm font-semibold">{t.water}</p>
      <div className="mt-2 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label={t.removeGlass}
          disabled={value === 0}
          onClick={() => onChange(Math.max(0, value - GLASS))}
        >
          <Minus aria-hidden />
        </Button>
        <p className="min-w-20 text-center" aria-live="polite">
          <span className="display text-2xl tabular-nums">{formatNumber(value / 1000)}</span> {value === 1000 ? t.litre : t.litres}
        </p>
        <Button size="icon" aria-label={t.addGlass} disabled={value >= MAX} onClick={() => onChange(Math.min(MAX, value + GLASS))}>
          <Plus aria-hidden />
        </Button>
      </div>
    </div>
  );
}
