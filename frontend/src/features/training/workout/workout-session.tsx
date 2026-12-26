import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import type { Workout } from "@/types/api";
import { useDeleteSet, useSaveSet } from "../hooks";
import { RestTimer } from "../rest-timer";
import { ExerciseFocus } from "./exercise-focus";
import { ExerciseNav } from "./exercise-nav";
import { FinishDialog } from "./finish-dialog";
import { Notices } from "./notices";
import type { SetValues } from "./number-input";
import { SessionClock } from "./session-clock";
import { SetForm } from "./set-form";
import { SetList } from "./set-list";
import { nextOpenIndex, nextSetNumber } from "./set-logic";
import { useWakeLock } from "./use-wake-lock";
import { trainingText } from "../messages";

const t = trainingText.workout;

/** The workout in progress. Built for one thumb: one exercise, two numbers, one button. */
export function WorkoutSession({ workout }: { workout: Workout }) {
  useWakeLock();
  const saveSet = useSaveSet(workout.id);
  const deleteSet = useDeleteSet(workout.id);
  const [index, setIndex] = useState(() => nextOpenIndex(workout.exercises) ?? 0);
  const [editing, setEditing] = useState<number | null>(null);
  const [rest, setRest] = useState<{ key: number; seconds: number } | null>(null);
  const [finishing, setFinishing] = useState(false);
  const top = useRef<HTMLDivElement>(null);

  const entry = workout.exercises[index];
  if (!entry) return <p>{t.noExercises}</p>;

  const openSet = nextSetNumber(entry);
  const formSet = editing ?? openSet;
  const nextIndex = nextOpenIndex(workout.exercises, index);
  const next = nextIndex === null ? undefined : workout.exercises[nextIndex];

  const select = (target: number) => {
    setIndex(target);
    setEditing(null);
    top.current?.scrollIntoView({ block: "start" });
  };

  const save = (setNumber: number, values: SetValues) => {
    saveSet.mutate({ exerciseId: entry.id, setNumber, ...values });
    if (editing !== null) return setEditing(null);
    const wasLastSet = workout.completed_sets + 1 >= workout.set_count;
    setRest((current) => (wasLastSet ? null : { key: (current?.key ?? 0) + 1, seconds: entry.rest_seconds }));
  };

  return (
    <div ref={top} data-phase={workout.phase} className="mx-auto max-w-xl scroll-mt-4 space-y-5 px-4 py-5 sm:px-6 lg:py-10">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg">{workout.title}</h1>
          <SessionClock startedAt={workout.started_at} />
        </div>
        <Button variant="outline" onClick={() => setFinishing(true)}>
          {t.finish}
        </Button>
      </div>
      <ExerciseNav exercises={workout.exercises} current={index} onSelect={select} />
      <ExerciseFocus key={entry.id} workoutId={workout.id} entry={entry} />

      {formSet !== null ? (
        <SetForm
          key={`${entry.id}-${entry.exercise.id}-${formSet}-${editing !== null}`}
          entry={entry}
          setNumber={formSet}
          onSave={(values) => save(formSet, values)}
          onCancel={editing === null ? undefined : () => setEditing(null)}
        />
      ) : next && nextIndex !== null ? (
        <Button className="h-14 w-full text-lg" onClick={() => select(nextIndex)}>
          {t.nextExercise(next.exercise.name)}
        </Button>
      ) : (
        <Button className="h-14 w-full text-lg" onClick={() => setFinishing(true)}>
          {t.allDone}
        </Button>
      )}

      {rest && (
        <div className="sticky bottom-24 z-10 rounded-card border bg-raised p-3 lg:bottom-4">
          <RestTimer key={rest.key} seconds={rest.seconds} autoStart />
        </div>
      )}
      <SetList
        entry={entry}
        onEdit={setEditing}
        onDelete={(setNumber) => {
          setEditing(null);
          deleteSet.mutate({ exerciseId: entry.id, setNumber });
        }}
      />
      <Notices notices={workout.notices} />
      {finishing && <FinishDialog workout={workout} onClose={() => setFinishing(false)} />}
    </div>
  );
}
