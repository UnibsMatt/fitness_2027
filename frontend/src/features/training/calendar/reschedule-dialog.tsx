import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { WorkoutSummary } from "@/types/api";
import { formatDate } from "@/utils/format";
import { useReschedule } from "../hooks";

interface RescheduleDialogProps {
  workout: WorkoutSummary;
  days: string[];
  onClose: () => void;
}

export function RescheduleDialog({ workout, days, onClose }: RescheduleDialogProps) {
  const reschedule = useReschedule();
  const move = (date: string) =>
    reschedule.mutate(
      { id: workout.id, date },
      {
        onSuccess: () => {
          toast.success(`${workout.title} moved to ${formatDate(date, "weekday")}`);
          onClose();
        },
      },
    );
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Move {workout.title}</DialogTitle>
          <DialogDescription>Pick a free day in the same week.</DialogDescription>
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
              {formatDate(date, "long")}
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
