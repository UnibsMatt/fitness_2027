import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useStopChallenge } from "../hooks";
import { challengeText } from "../messages";

const t = challengeText.stop;

export function StopChallenge() {
  const [open, setOpen] = useState(false);
  const stop = useStopChallenge();
  return (
    <section aria-labelledby="stop-challenge" className="border-t pt-6">
      <h2 id="stop-challenge" className="text-xl">
        {t.heading}
      </h2>
      <p className="mt-2 mb-4 max-w-prose text-muted-foreground">
        {t.body}
      </p>
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t.open}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t.title}</DialogTitle>
            <DialogDescription>{t.description}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setOpen(false)}>{t.keep}</Button>
            <Button variant="destructive" disabled={stop.isPending} onClick={() => stop.mutate()}>
              {stop.isPending ? t.stopping : t.confirm}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
