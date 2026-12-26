import { amountText, setText as loadedSetText } from "@/features/training/workout/set-logic";
import type { FinalReport } from "@/types/api";
import { progressText } from "../messages";

const t = progressText.report;

function setText(amount: number, weight: number | null, counted: string) {
  const unit = counted === "seconds" ? "seconds" : "reps";
  return weight === null ? amountText(amount, unit) : loadedSetText({ amount, weight_kg: weight }, unit);
}

export function Improvements({ items }: { items: FinalReport["improvements"] }) {
  return (
    <section aria-labelledby="improvements" className="break-inside-avoid">
      <h2 id="improvements" className="mb-3 text-2xl">
        {t.thenNow}
      </h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground">{t.compare}</p>
      ) : (
        <div className="overflow-x-auto rounded-card border bg-card">
          <table className="w-full text-left">
            <thead className="border-b text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  {t.exercise}
                </th>
                <th scope="col" className="px-2 py-3">
                  {t.first}
                </th>
                <th scope="col" className="px-4 py-3">
                  {t.latest}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {items.map((item) => (
                <tr key={item.exercise}>
                  <th scope="row" className="px-4 py-3 font-semibold">
                    {item.exercise}
                  </th>
                  <td className="px-2 py-3">{setText(item.first_amount, item.first_weight_kg, item.unit)}</td>
                  <td className="px-4 py-3">{setText(item.last_amount, item.last_weight_kg, item.unit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
