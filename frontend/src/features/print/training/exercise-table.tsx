import { formatNumber } from "@/i18n";
import type { WorkoutExercise } from "@/types/api";
import { trainingText } from "../../training/messages";
import { inMinutes, setText, targetText } from "../../training/workout/set-logic";
import { trainingPrintText as t } from "./messages";

const CELL = "border border-input px-1 py-1.5 align-top sm:px-2";
/** One tick is enough for these; there is no load to write down. */
const TICK_ONLY = ["conditioning", "mobility"];

function restText(seconds: number): string {
  if (seconds <= 0) return "–";
  return seconds >= 120 && seconds % 60 === 0 ? t.minutes(seconds / 60) : t.seconds(seconds);
}

export function ExerciseTable({ label, entries, explained }: {
  label: string;
  entries: WorkoutExercise[];
  /** Entries that print their technique notes. */
  explained: Set<WorkoutExercise>;
}) {
  return (
    <table aria-label={label} className="w-full table-fixed border-collapse text-sm wrap-break-word tabular-nums">
      <thead>
        <tr className="text-left">
          <th scope="col" className={`${CELL} w-[40%]`}>{t.exercise}</th>
          <th scope="col" className={`${CELL} w-[18%]`}>{t.target}</th>
          <th scope="col" className={`${CELL} w-[14%] sm:w-[11%]`}>{t.restColumn}</th>
          <th scope="col" className={CELL}>{t.log}</th>
        </tr>
      </thead>
      <tbody>
        {entries.map((entry) => (
          <ExerciseRow key={entry.id} entry={entry} explained={explained.has(entry)} />
        ))}
      </tbody>
    </table>
  );
}

function ExerciseRow({ entry, explained }: { entry: WorkoutExercise; explained: boolean }) {
  const { exercise, target_sets, suggested_weight_kg } = entry;
  const target = targetText(entry);
  return (
    <tr className="break-inside-avoid">
      <th scope="row" className={`${CELL} text-left font-normal`}>
        <span className="font-semibold">{exercise.name}</span>
        {suggested_weight_kg !== null && (
          <span className="block">{t.suggested(formatNumber(suggested_weight_kg))}</span>
        )}
        {explained && (
          <span className="block text-[0.8125rem] leading-snug">
            {exercise.technique.join(" ")}
            {exercise.caution && (
              <span className="block">
                {trainingText.exercise.caution}
                {exercise.caution}
              </span>
            )}
          </span>
        )}
      </th>
      <td className={CELL}>{inMinutes(entry) && target_sets === 1 ? target : `${target_sets} × ${target}`}</td>
      <td className={CELL}>{restText(entry.rest_seconds)}</td>
      <td className={CELL}>
        <WriteIn entry={entry} />
      </td>
    </tr>
  );
}

function WriteIn({ entry }: { entry: WorkoutExercise }) {
  const { exercise, sets, target_sets } = entry;
  const logged = new Map(sets.map((set) => [set.set_number, setText(set, exercise.unit)]));

  if (TICK_ONLY.includes(exercise.pattern) || inMinutes(entry)) {
    if (logged.size > 0) return <>{[...logged.values()].join(", ")}</>;
    return (
      <span className="block size-6 border border-foreground">
        <span className="sr-only">{t.doneBox}</span>
      </span>
    );
  }

  const count = Math.max(target_sets, ...logged.keys());
  return (
    <ul className="flex flex-wrap gap-1">
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="flex h-8 min-w-14 max-w-full items-center justify-center border border-foreground px-1">
          {logged.get(index + 1) ?? <span className="sr-only">{t.setBox(index + 1)}</span>}
        </li>
      ))}
    </ul>
  );
}
