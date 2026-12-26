import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PrepTask } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatMinutes } from "@/utils/format";

import { useCheckTask } from "../hooks";
import { prepText } from "../messages";
import { clockAt, groupByStart, STAGE_LABELS } from "../prep-time";
import { useStartTime } from "../use-start-time";

function TaskRow({ task, week }: { task: PrepTask; week: string }) {
  const check = useCheckTask(week);
  return (
    <li>
      <label className="flex min-h-16 items-start gap-4 py-3">
        <Checkbox
          className="mt-0.5 size-8"
          checked={task.checked}
          onCheckedChange={(checked) => check.mutate({ id: task.id, checked: checked === true })}
        />
        <span className={cn("min-w-0 flex-1", task.checked && "text-muted-foreground")}>
          <span className={cn("block text-xl leading-snug font-semibold", task.checked && "line-through")}>
            {task.title}
          </span>
          <span className="block text-muted-foreground">
            {STAGE_LABELS[task.stage]}, {formatMinutes(task.minutes)}
          </span>
          {task.detail && <span className="mt-1 block text-lg leading-snug">{task.detail}</span>}
          {task.storage && (
            <span className="mt-2 block text-lg leading-snug">
              <strong className="font-semibold">{prepText.timeline.store}</strong> {task.storage}
            </span>
          )}
        </span>
      </label>
    </li>
  );
}

export function PrepTimeline({ tasks, week }: { tasks: PrepTask[]; week: string }) {
  const [start, setStart] = useStartTime();
  return (
    <section aria-labelledby="timeline-title">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 id="timeline-title" className="text-2xl">
          {prepText.timeline.title}
        </h2>
        <div className="flex items-center gap-3">
          <Label htmlFor="prep-start">{prepText.timeline.start}</Label>
          <Input
            id="prep-start"
            type="time"
            className="w-32 text-lg tabular-nums"
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </div>
      </div>
      <ol className="mt-5">
        {groupByStart(tasks).map((group) => {
          const done = group.tasks.every((task) => task.checked);
          return (
            <li key={group.minute} className="relative pb-6 pl-10 last:pb-0">
              <span aria-hidden className="absolute top-3 bottom-0 left-[0.6875rem] w-0.5 bg-border" />
              <span
                aria-hidden
                className={cn(
                  "absolute top-0.5 left-0 size-6 rounded-full border-[7px] bg-background transition-colors",
                  done ? "border-phase" : "border-input",
                )}
              />
              <h3 className="text-xl tabular-nums">
                {clockAt(start, group.minute)}
                {group.tasks.length > 1 && (
                  <span className="ml-3 font-sans text-base font-normal text-muted-foreground">{prepText.timeline.sideBySide}</span>
                )}
              </h3>
              <ul className="divide-y divide-border">
                {group.tasks.map((task) => (
                  <TaskRow key={task.id} task={task} week={week} />
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
