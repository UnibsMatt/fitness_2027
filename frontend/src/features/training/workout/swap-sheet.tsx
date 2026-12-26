import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import type { WorkoutExercise } from "@/types/api";
import type { SwapScope } from "../api";
import { useAlternatives, useSwapExercise } from "../hooks";
import { ChoiceList } from "./choice-list";

interface SwapSheetProps {
  workoutId: string;
  entry: WorkoutExercise;
  open: boolean;
  onClose: () => void;
}

const SCOPES: { value: SwapScope; label: string; detail: string }[] = [
  { value: "this", label: "Only this workout", detail: "Next time you get the original back." },
  { value: "remaining", label: "All remaining workouts", detail: "For the rest of your challenge." },
];

export function SwapSheet({ workoutId, entry, open, onClose }: SwapSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>Swap {entry.exercise.name}</SheetTitle>
          <SheetDescription>These train the same movement with what you have.</SheetDescription>
        </SheetHeader>
        {open && <SwapForm workoutId={workoutId} entry={entry} onClose={onClose} />}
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
          Try again
        </Button>
      </div>
    );
  }
  if (!alternatives.data) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Loading alternatives">
        <Skeleton className="h-14" />
        <Skeleton className="h-14" />
      </div>
    );
  }
  if (alternatives.data.length === 0) {
    return (
      <p>
        Nothing else fits your equipment for this movement. You can leave it out today and log the rest.
      </p>
    );
  }

  const replacement = alternatives.data.find((exercise) => exercise.id === choice);
  return (
    <div className="space-y-5">
      <ChoiceList
        legend="Swap it for"
        name="replacement"
        value={choice}
        onChange={setChoice}
        options={alternatives.data.map((item) => ({ value: item.id, label: item.name, detail: item.description }))}
      />
      <ChoiceList legend="Use it in" name="scope" value={scope} onChange={setScope} options={SCOPES} />
      {entry.sets.length > 0 && (
        <p className="text-sm text-muted-foreground">You already logged sets here. Swap before the first set if you can.</p>
      )}
      <Button
        className="h-12 w-full"
        disabled={!replacement || isPending}
        onClick={() =>
          replacement &&
          swap({ exerciseId: entry.id, replacementId: replacement.id, scope }, () => {
            toast.success(`Swapped to ${replacement.name}`);
            onClose();
          })
        }
      >
        {isPending ? "Swapping…" : "Swap exercise"}
      </Button>
    </div>
  );
}
