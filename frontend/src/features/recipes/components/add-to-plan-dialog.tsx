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

import { recipesText } from "../messages";
import { AddToPlanForm } from "./add-to-plan-form";

export function AddToPlanDialog({ recipe }: { recipe: Recipe }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>{recipesText.addToPlan.open}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{recipesText.addToPlan.open}</DialogTitle>
          <DialogDescription>
            {recipesText.addToPlan.replacesPicked(recipe.title)}
          </DialogDescription>
        </DialogHeader>
        <AddToPlanForm recipe={recipe} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  );
}
