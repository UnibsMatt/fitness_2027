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
import { nutritionText } from "../messages";

const text = nutritionText.regenerate;

export function RegenerateDialog({ week }: { week: string }) {
  const [open, setOpen] = useState(false);
  const create = useCreateMealPlan(week);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          {text.again}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{text.title}</DialogTitle>
          <DialogDescription>
            {text.body}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">
              {text.keep}
            </Button>
          </DialogClose>
          <Button
           
            disabled={create.isPending}
            onClick={() => create.mutate(true, { onSuccess: () => setOpen(false) })}
          >
            {create.isPending ? nutritionText.common.planning : text.again}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
