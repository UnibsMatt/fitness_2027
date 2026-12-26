import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WorkoutSummary } from "@/types/api";
import { formatDate } from "@/utils/format";
import { useReschedule } from "../hooks";
import { trainingText } from "../messages";

interface RescheduleDialogProps {
  workout: WorkoutSummary;
  days: string[];
  onClose: () => void;
}

const t = trainingText.calendar;

export function RescheduleDialog({ workout, days, onClose }: RescheduleDialogProps) {
  const reschedule = useReschedule();
  const move = (date: string) =>
    reschedule.mutate(
      { id: workout.id, date },
      {
        onSuccess: () => {
          toast.success(t.moved(workout.title, date));
          onClose();
        },
      },
    );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.moveNamed(workout.title)}</DialogTitle>
          <DialogDescription>{t.pickDay}</DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {days.map((date) => (
            <Button
              key={date}
              variant="outline"
              className="h-12 justify-start"
              disabled={reschedule.isPending}
              onClick={() => move(date)}
            >
              <span className="first-letter:uppercase">{formatDate(date, "long")}</span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
