import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";

const GLASS = 250;
const MAX = 10_000;

/** One tap, one glass. No target: how much is right differs per person and day. */
export function WaterField({ value, onChange }: { value: number; onChange: (ml: number) => void }) {
  return (
    <div role="group" aria-label="Water">
      <p className="text-sm font-semibold">Water</p>
      <div className="mt-2 flex items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label="Take away a glass"
          disabled={value === 0}
          onClick={() => onChange(Math.max(0, value - GLASS))}
        >
          <Minus aria-hidden />
        </Button>
        <p className="min-w-20 text-center" aria-live="polite">
          <span className="display text-2xl tabular-nums">{Number((value / 1000).toFixed(2))}</span> litres
        </p>
        <Button size="icon" aria-label="Add a glass, 250 ml" disabled={value >= MAX} onClick={() => onChange(Math.min(MAX, value + GLASS))}>
          <Plus aria-hidden />
        </Button>
      </div>
    </div>
  );
}
