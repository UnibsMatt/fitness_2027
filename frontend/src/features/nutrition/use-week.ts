import { useSearchParams } from "react-router";

import { mondayOf, todayIso } from "@/utils/format";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** The week on screen lives in the address, so links and the back button keep it. */
export function useWeek(fallback = mondayOf(todayIso())): [string, (week: string) => void] {
  const [params, setParams] = useSearchParams();
  const asked = params.get("week");
  const valid = asked !== null && ISO_DATE.test(asked) && !Number.isNaN(Date.parse(asked));
  const setWeek = (week: string) =>
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.set("week", week);
      next.delete("day");
      return next;
    });
  return [valid ? mondayOf(asked) : fallback, setWeek];
}
