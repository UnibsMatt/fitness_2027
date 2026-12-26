import type { FinalReport } from "@/types/api";

const setText = (amount: number, weight: number | null, unit: string) =>
  weight === null ? `${amount} ${unit}` : `${amount} × ${weight} kg`;

export function Improvements({ items }: { items: FinalReport["improvements"] }) {
  return (
    <section aria-labelledby="improvements" className="break-inside-avoid">
      <h2 id="improvements" className="mb-3 text-2xl">
        Then and now
      </h2>
      {items.length === 0 ? (
        <p className="text-muted-foreground">Log an exercise in two or more workouts to compare them here.</p>
      ) : (
        <div className="overflow-x-auto rounded-card border bg-card">
          <table className="w-full text-left">
            <thead className="border-b text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3">
                  Exercise
                </th>
                <th scope="col" className="px-2 py-3">
                  First
                </th>
                <th scope="col" className="px-4 py-3">
                  Latest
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
