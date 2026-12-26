import { Button } from "@/components/ui/button";

import { bookText } from "../messages";

const text = bookText.page;

function Options<T extends string | number | boolean>(props: {
  legend: string;
  name: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">{props.legend}</legend>
      <div className="flex flex-wrap gap-2">
        {props.options.map((option) => (
          <label
            key={String(option.value)}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-control border border-input px-3 has-checked:border-foreground has-checked:bg-popover"
          >
            <input
              type="radio"
              name={props.name}
              checked={props.value === option.value}
              onChange={() => props.onChange(option.value)}
              className="accent-foreground"
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ChoicesProps {
  next: boolean;
  weeks: number;
  onStart: (next: boolean) => void;
  onWeeks: (weeks: number) => void;
  /** Present only while the document waits to be asked for. */
  onPrepare: (() => void) | null;
}

export function Choices({ next, weeks, onStart, onWeeks, onPrepare }: ChoicesProps) {
  return (
    <>
      <Options
        legend={text.start}
        name="print-start"
        value={next}
        onChange={onStart}
        options={[
          { value: false, label: text.thisWeek },
          { value: true, label: text.nextWeek },
        ]}
      />
      <Options
        legend={text.howMany}
        name="print-weeks"
        value={weeks}
        onChange={onWeeks}
        options={[1, 2, 3, 4].map((value) => ({ value, label: text.weeks(value) }))}
      />
      {onPrepare && (
        <div className="flex basis-full flex-wrap items-center gap-3">
          <Button onClick={onPrepare}>{text.prepare}</Button>
          <p className="text-sm text-muted-foreground">{text.willPlan}</p>
        </div>
      )}
    </>
  );
}
