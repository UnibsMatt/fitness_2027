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

export function FinishDialog({ workout, onClose }: { workout: Workout; onClose: () => void }) {
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Finish {workout.title}</DialogTitle>
          <DialogDescription>
            {workout.completed_sets < workout.set_count
              ? `You logged ${workout.completed_sets} of ${workout.set_count} sets. Finishing early is fine.`
              : "All sets logged. How did it go?"}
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
      return setError("Enter the duration in whole minutes.");
    }
    if (effort === null || energy === null || pain === null) {
      return setError("Answer effort, energy and pain so next week can be planned well.");
    }
    setError(null);
    // The page switches to the summary once the workout is completed, which closes this dialog.
    complete.mutate({ duration_minutes: minutes, effort, energy, had_pain: pain === "yes", notes: notes.trim() });
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="space-y-2">
        <Label htmlFor="duration">Duration in minutes</Label>
        <Input
          id="duration"
          inputMode="numeric"
         
          value={duration}
          onChange={(event) => setDuration(event.target.value)}
        />
      </div>
      <ScoreInput label="Effort" value={effort} onChange={setEffort} low="Easy" high="Very hard" />
      <ScoreInput label="Energy" value={energy} onChange={setEnergy} low="Drained" high="Full of energy" />
      <ChoiceList
        legend="Did anything hurt?"
        name="pain"
        value={pain}
        onChange={setPain}
        options={[
          { value: "no", label: "No", detail: "Tired muscles don't count." },
          { value: "yes", label: "Yes, I felt pain" },
        ]}
      />
      {pain === "yes" && <PainAdvice />}
      <div className="space-y-2">
        <Label htmlFor="workout-notes">Notes, if you like</Label>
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
        {complete.isPending ? "Saving…" : "Save workout"}
      </Button>
    </form>
  );
}
