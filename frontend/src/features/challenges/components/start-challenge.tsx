import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ChoiceList } from "@/features/training/workout/choice-list";
import { addDays, formatDate, mondayOf, todayIso } from "@/utils/format";
import { useStartChallenge, type StartChoice } from "../hooks";
import { challengeText } from "../messages";

const t = challengeText.start;

export function StartChallenge({ title, body }: { title: string; body: string }) {
  const start = useStartChallenge();
  const [choice, setChoice] = useState<StartChoice>("next_monday");
  const monday = mondayOf(todayIso());
  return (
    <section aria-labelledby="start-challenge" className="max-w-xl space-y-5 rounded-card border bg-card p-4 sm:p-6">
      <div>
        <h2 id="start-challenge" className="text-2xl">
          {title}
        </h2>
        <p className="mt-2 text-muted-foreground">{body}</p>
      </div>
      <ChoiceList
        legend={t.when}
        name="start"
        value={choice}
        onChange={setChoice}
        options={[
          { value: "this_week", label: t.thisWeek, detail: t.thisWeekDetail(formatDate(monday, "long")) },
          { value: "next_monday", label: t.nextMonday, detail: t.nextMondayDetail(formatDate(addDays(monday, 7), "long")) },
        ]}
      />
      <Button size="lg" className="w-full" disabled={start.isPending} onClick={() => start.mutate(choice)}>
        {start.isPending ? t.building : t.submit}
      </Button>
    </section>
  );
}
