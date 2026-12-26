import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { Exercise } from "@/types/api";
import { TechniqueNotes } from "../exercises/technique-notes";

interface TechniqueSheetProps {
  exercise: Exercise;
  open: boolean;
  onClose: () => void;
}

export function TechniqueSheet({ exercise, open, onClose }: TechniqueSheetProps) {
  return (
    <Sheet open={open} onOpenChange={(next) => !next && onClose()}>
      <SheetContent side="bottom">
        <SheetHeader>
          <SheetTitle>{exercise.name}</SheetTitle>
          <SheetDescription>{exercise.description}</SheetDescription>
        </SheetHeader>
        <div className="space-y-4">
          <TechniqueNotes exercise={exercise} />
          <p className="text-muted-foreground">
            If something hurts, stop this movement. You can swap it or leave it out today.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
