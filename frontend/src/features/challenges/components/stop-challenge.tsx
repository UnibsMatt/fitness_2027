import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStopChallenge } from "../hooks";

export function StopChallenge() {
  const [open, setOpen] = useState(false);
  const stop = useStopChallenge();
  return (
    <section aria-labelledby="stop-challenge" className="border-t pt-6">
      <h2 id="stop-challenge" className="text-xl">
        Need to stop?
      </h2>
      <p className="mt-2 mb-4 max-w-prose text-muted-foreground">
        If life got in the way of a week or two, you can simply carry on. Stopping ends this challenge for good.
      </p>
      <Button variant="outline" onClick={() => setOpen(true)}>
        Stop this challenge
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Stop this challenge?</DialogTitle>
            <DialogDescription>
              The remaining workouts won't be part of your plan any more. You can start a new 20 weeks whenever you like,
              but not resume this one.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setOpen(false)}>Keep going</Button>
            <Button variant="destructive" disabled={stop.isPending} onClick={() => stop.mutate()}>
              {stop.isPending ? "Stopping…" : "Stop challenge"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
