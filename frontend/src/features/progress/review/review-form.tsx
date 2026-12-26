import { useState, type FormEvent } from "react";

import { ScoreInput } from "@/components/score-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { WeeklyReview } from "@/types/api";
import { useSubmitReview } from "../hooks";
import { progressText } from "../messages";

const t = progressText.form;

interface ReviewFormProps {
  week: number;
  review: WeeklyReview | null; // earlier answers, when changing them
  onSaved: () => void;
}

export function ReviewForm({ week, review, onSaved }: ReviewFormProps) {
  const submit = useSubmitReview(week);
  const [energy, setEnergy] = useState(review?.energy ?? null);
  const [recovery, setRecovery] = useState(review?.recovery ?? null);
  const [difficulty, setDifficulty] = useState(review?.difficulty ?? null);
  const [journal, setJournal] = useState(review?.journal ?? "");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (energy === null || recovery === null || difficulty === null) {
      return setError(t.missing);
    }
    setError(null);
    submit.mutate({ energy, recovery, difficulty, journal: journal.trim() }, { onSuccess: onSaved });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 rounded-card border bg-card p-4 sm:p-6">
      <h2 className="text-2xl">{t.title}</h2>
      <ScoreInput label={t.energy} value={energy} onChange={setEnergy} low={t.drained} high={t.full} />
      <ScoreInput label={t.recovery} value={recovery} onChange={setRecovery} low={t.wornOut} high={t.fresh} />
      <ScoreInput label={t.difficulty} value={difficulty} onChange={setDifficulty} low={t.veryEasy} high={t.tooHard} />
      <div className="space-y-2">
        <Label htmlFor="journal">{t.journal}</Label>
        <Textarea
          id="journal"
          rows={4}
          maxLength={4000}
          placeholder={t.placeholder}
          value={journal}
          onChange={(event) => setJournal(event.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={submit.isPending}>
        {submit.isPending ? t.saving : t.save}
      </Button>
    </form>
  );
}
