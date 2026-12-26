import type { TrainingPrintWeek, Workout, WorkoutExercise } from "@/types/api";
import { formatDate, formatMinutes, PHASE_NAMES } from "@/utils/format";
import { PrintDay, PrintWeek } from "../print-page";
import { ExerciseTable } from "./exercise-table";
import { trainingPrintText as t } from "./messages";
import { daysOfWeek, firstAppearances } from "./print-logic";

/** Workouts up to this size are kept on one sheet; longer ones may break between rows. */
const SMALL_WORKOUT = 5;

export function WeekDocument({ item }: { item: TrainingPrintWeek }) {
  const { week } = item;
  const explained = firstAppearances(item);
  const range = t.range(formatDate(week.starts_on), formatDate(week.ends_on));
  return (
    <PrintWeek
      title={t.week(week.number, PHASE_NAMES[week.phase] ?? "")}
      detail={week.is_deload ? `${range}, ${t.recoveryWeek}` : range}
    >
      {daysOfWeek(item).map(({ date, workouts }) => (
        <PrintDay key={date} title={formatDate(date, "long")} detail={workouts.length === 0 ? t.rest : undefined}>
          {workouts.map((workout) => (
            <WorkoutBlock key={workout.id} workout={workout} explained={explained} />
          ))}
        </PrintDay>
      ))}
    </PrintWeek>
  );
}

function WorkoutBlock({ workout, explained }: { workout: Workout; explained: Set<WorkoutExercise> }) {
  const small = workout.exercises.length <= SMALL_WORKOUT;
  return (
    <div className={small ? "mb-4 break-inside-avoid" : "mb-4"}>
      <div className="mb-2 break-after-avoid">
        <h4 className="text-lg">{workout.title}</h4>
        <p className="text-sm">
          {t.about(formatMinutes(workout.estimated_minutes))}
          {workout.status === "completed" && `, ${t.completed}`}
        </p>
        <p className="text-sm">{t.warmUp}</p>
      </div>
      <ExerciseTable label={workout.title} entries={workout.exercises} explained={explained} />
    </div>
  );
}
