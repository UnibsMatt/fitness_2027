import { useId, type ReactNode } from "react";

import { trainingPrintText as t } from "./messages";
import { SPANS, TOTAL_WEEKS, type Span } from "./print-logic";

const SPAN_LABELS: Record<Span, string> = { 1: t.oneWeek, 4: t.month, 20: t.all };

interface PrintControlsProps {
  week: number;
  span: Span;
  onChoose: (next: { week?: number; span?: Span }) => void;
}

export function PrintControls({ week, span, onChoose }: PrintControlsProps) {
  return (
    <>
      <Picker label={t.startWeek} value={week} disabled={span === TOTAL_WEEKS} onChange={(value) => onChoose({ week: value })}>
        {Array.from({ length: TOTAL_WEEKS }, (_, index) => (
          <option key={index + 1} value={index + 1}>
            {t.weekOption(index + 1)}
          </option>
        ))}
      </Picker>
      <Picker label={t.howMuch} value={span} onChange={(value) => onChoose({ span: value as Span })}>
        {SPANS.map((value) => (
          <option key={value} value={value}>
            {SPAN_LABELS[value]}
          </option>
        ))}
      </Picker>
    </>
  );
}

interface PickerProps {
  label: string;
  value: number;
  disabled?: boolean;
  onChange: (value: number) => void;
  children: ReactNode;
}

function Picker({ label, value, disabled, onChange, children }: PickerProps) {
  const id = useId();
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 rounded-control border border-input bg-background px-3 py-2 disabled:opacity-50"
      >
        {children}
      </select>
    </div>
  );
}
