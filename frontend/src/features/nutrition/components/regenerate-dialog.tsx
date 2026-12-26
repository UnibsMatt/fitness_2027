import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import { useCreateMealPlan } from "../hooks";

export function RegenerateDialog({ week }: { week: string }) {
  const [open, setOpen] = useState(false);
  const create = useCreateMealPlan(week);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="h-11">
          Plan again
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Plan this week again?</DialogTitle>
          <DialogDescription>
            Meals you have marked done stay as they are. The others get new recipes, including any you chose or changed
            yourself, and the shopping list and Sunday prep follow.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className="h-11">
              Keep this plan
            </Button>
          </DialogClose>
          <Button
            className="h-11"
            disabled={create.isPending}
            onClick={() => create.mutate(true, { onSuccess: () => setOpen(false) })}
          >
            {create.isPending ? "Planning…" : "Plan again"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
