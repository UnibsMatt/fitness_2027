import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import type { Recipe } from "@/types/api";

import { AddToPlanForm } from "./add-to-plan-form";

export function AddToPlanDialog({ recipe }: { recipe: Recipe }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Add to my week</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add to my week</DialogTitle>
          <DialogDescription>
            {recipe.title} takes the place of the meal you pick. Your shopping list and Sunday prep follow.
          </DialogDescription>
        </DialogHeader>
        <AddToPlanForm recipe={recipe} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
