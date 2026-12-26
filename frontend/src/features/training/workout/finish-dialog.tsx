import { useState, type FormEvent } from "react";

import { ScoreInput } from "@/components/score-input";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Workout } from "@/types/api";
import { useCompleteWorkout } from "../hooks";
import { ChoiceList } from "./choice-list";
import { parseNumber } from "./number-input";
import { PainAdvice } from "./pain-advice";
import { sessionMinutes } from "./set-logic";
import { trainingText } from "../messages";

const t = trainingText.finish;

export function FinishDialog({ workout, onClose }: { workout: Workout; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.title(workout.title)}</DialogTitle>
          <DialogDescription>
            {workout.completed_sets < workout.set_count
              ? t.early(workout.completed_sets, workout.set_count)
              : t.allLogged}
          </DialogDescription>
        </DialogHeader>
        <FinishForm workout={workout} />
      </DialogContent>
    </Dialog>
  );
}

function FinishForm({ workout }: { workout: Workout }) {
  const complete = useCompleteWorkout(workout.id);
  const [duration, setDuration] = useState(() => String(sessionMinutes(workout, Date.now())));
  const [effort, setEffort] = useState<number | null>(null);
  const [energy, setEnergy] = useState<number | null>(null);
  const [pain, setPain] = useState<"no" | "yes" | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const minutes = parseNumber(duration);
    if (minutes === null || !Number.isInteger(minutes) || minutes < 1 || minutes > 600) {
      return setError(t.wrongDuration);
    }
    if (effort === null || energy === null || pain === null) {
      return setError(t.missing);
    }
    setError(null);
    // The page switches to the summary once the workout is completed, which closes this dialog.
    complete.mutate({ duration_minutes: minutes, effort, energy, had_pain: pain === "yes", notes: notes.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="duration">{t.duration}</Label>
        <Input
          id="duration"
          inputMode="numeric"
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
        />
      </div>
      <ScoreInput label={t.effort} value={effort} onChange={setEffort} low={t.easy} high={t.veryHard} />
      <ScoreInput label={t.energy} value={energy} onChange={setEnergy} low={t.drained} high={t.full} />
      <ChoiceList
        legend={t.hurt}
        name="pain"
        value={pain}
        onChange={setPain}
        options={[
          { value: "no", label: t.no, detail: t.tired },
          { value: "yes", label: t.yes },
        ]}
      />
      {pain === "yes" && <PainAdvice />}
      <div className="space-y-2">
        <Label htmlFor="workout-notes">{t.notes}</Label>
        <Textarea
          id="workout-notes"
          maxLength={2000}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="h-12 w-full" disabled={complete.isPending}>
        {complete.isPending ? t.saving : t.save}
      </Button>
    </form>
  );
}
