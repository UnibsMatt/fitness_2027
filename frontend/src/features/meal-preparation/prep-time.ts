import type { PrepStage, PrepTask } from "@/types/api";
import { addDays, mondayOf, todayIso } from "@/utils/format";

export const STAGE_LABELS: Record<PrepStage, string> = {
  wash: "Wash and chop",
  long_cook: "Slow cooking",
  batch_cook: "Batch cooking",
  assemble: "Put together",
  store: "Store",
};

/** Prep happens the Sunday before, so on a Sunday the week that matters is the next one. */
export const prepWeek = () => mondayOf(addDays(todayIso(), 1));

/** "10:15" for a kitchen start of "10:00" and a task 15 minutes in. */
export function clockAt(start: string, minute: number): string {
  const [hours = 0, minutes = 0] = start.split(":").map(Number);
  const total = (hours * 60 + minutes + minute) % (24 * 60);
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

/** Tasks that begin together run side by side. */
export function groupByStart(tasks: PrepTask[]): { minute: number; tasks: PrepTask[] }[] {
  const groups = new Map<number, PrepTask[]>();
  for (const task of [...tasks].sort((a, b) => a.start_minute - b.start_minute)) {
    groups.set(task.start_minute, [...(groups.get(task.start_minute) ?? []), task]);
  }
  return [...groups].map(([minute, group]) => ({ minute, tasks: group }));
}
