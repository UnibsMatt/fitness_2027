import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { WorkoutExercise } from "@/types/api";
import type { SwapScope } from "../api";
import { useAlternatives, useSwapExercise } from "../hooks";
import { ChoiceList } from "./choice-list";
import { trainingText } from "../messages";

interface SwapSheetProps {
  workoutId: string;
  entry: WorkoutExercise;
  open: boolean;
  onClose: () => void;
}

const t = trainingText.swap;

const SCOPES: { value: SwapScope; label: string; detail: string }[] = [
  { value: "this", label: t.thisOne, detail: t.thisDetail },
  { value: "remaining", label: t.remaining, detail: t.remainingDetail },
];

export function SwapSheet({ workoutId, entry, open, onClose }: SwapSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{t.title(entry.exercise.name)}</SheetTitle>
          <SheetDescription>{t.description}</SheetDescription>
        </SheetHeader>
        {open &&
          (entry.sets.length > 0 ? (
            <p>{t.locked}</p>
          ) : (
            <SwapForm workoutId={workoutId} entry={entry} onClose={onClose} />
          ))}
      </SheetContent>
    </Sheet>
  );
}

function SwapForm({ workoutId, entry, onClose }: Omit<SwapSheetProps, "open">) {
  const alternatives = useAlternatives(workoutId, entry.id, true);
  const { swap, isPending } = useSwapExercise(workoutId);
  const [choice, setChoice] = useState<string | null>(null);
  const [scope, setScope] = useState<SwapScope>("this");

  if (alternatives.error) {
    return (
      <div className="space-y-3" role="alert">
        <p>{alternatives.error.message}</p>
        <Button onClick={() => void alternatives.refetch()}>
          {t.retry}
        </Button>
      </div>
    );
  }
  if (!alternatives.data) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label={t.loading}>
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    );
  }
  if (alternatives.data.length === 0) {
    return (
      <p>{t.none}</p>
    );
  }

  const replacement = alternatives.data.find((exercise) => exercise.id === choice);
  return (
    <div className="space-y-5">
      <ChoiceList
        legend={t.forLegend}
        name="replacement"
        value={choice}
        onChange={setChoice}
        options={alternatives.data.map((item) => ({ value: item.id, label: item.name, detail: item.description }))}
      />
      <ChoiceList legend={t.inLegend} name="scope" value={scope} onChange={setScope} options={SCOPES} />
      <Button
        className="h-12 w-full"
        disabled={!replacement || isPending}
        onClick={() =>
          replacement &&
          swap({ exerciseId: entry.id, replacementId: replacement.id, scope }, () => {
            toast.success(t.done(replacement.name));
            onClose();
          })
        }
      >
        {isPending ? t.swapping : t.confirm}
      </Button>
    </div>
  );
}
