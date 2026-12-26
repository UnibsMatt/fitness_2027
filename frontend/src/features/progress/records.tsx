import { amountText } from "@/features/training/workout/set-logic";
import { formatNumber } from "@/i18n";
import type { ProgressOverview } from "@/types/api";
import { formatDate } from "@/utils/format";
import { progressText } from "./messages";

type Record = ProgressOverview["records"][number];

function best({ best_amount, best_weight_kg, unit }: Record) {
  const amount = amountText(best_amount, unit);
  return best_weight_kg === null ? amount : `${formatNumber(best_weight_kg)} kg, ${amount}`;
}

const t = progressText.records;

/** The best sets from normal training. The app never asks anyone to test a maximum. */
export function Records({ records, onSelect }: { records: Record[]; onSelect: (exerciseId: string) => void }) {
  return (
    <section aria-labelledby="records" className="rounded-card border bg-card p-4 sm:p-5">
      <h3 id="records" className="text-xl">
        {t.title}
      </h3>
      <p className="mt-1 text-muted-foreground">{t.note}</p>
      {records.length === 0 ? (
        <p className="mt-4 text-muted-foreground">{t.empty}</p>
      ) : (
        <ul className="mt-3 divide-y">
          {records.map((record) => (
            <li key={record.exercise_id}>
              <button
                type="button"
                onClick={() => onSelect(record.exercise_id)}
                className="flex min-h-14 w-full items-center justify-between gap-4 rounded-control px-1 py-2 text-left hover:bg-raised"
              >
                <span className="font-semibold">{record.exercise}</span>
                <span className="text-right tabular-nums">
                  {best(record)}
                  <span className="block text-sm text-muted-foreground">{formatDate(record.date, "short")}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
