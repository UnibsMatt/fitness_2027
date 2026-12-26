import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import type { Dashboard } from "@/types/api";
import { cn } from "@/utils/cn";
import { formatDate, mondayOf } from "@/utils/format";
import { weekText as t } from "../messages";

function trainingText({ planned, remaining }: Dashboard["week"]): string {
  if (planned === 0) return t.nonePlanned;
  if (remaining === 0) return t.noneLeft;
  return t.toGo(remaining);
}

function shoppingText({ shopping_total: total, shopping_checked: checked }: Dashboard["week"]): string {
  if (total === 0) return t.fromPlan;
  return checked === total ? t.allTicked : t.ticked(checked, total);
}

export function WeekOverview({ week, date }: { week: Dashboard["week"]; date: string }) {
  const monday = mondayOf(date);
  const links = [
    { to: `/nutrition?week=${monday}`, title: t.mealPlan, body: t.allDays },
    { to: `/shopping?week=${monday}`, title: t.shoppingList, body: shoppingText(week) },
    { to: "/prep", title: t.prep, body: t.prepBody },
  ];
  return (
    <section aria-labelledby="this-week" className="grid gap-6 border-t pt-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-14">
      <div>
        <h2 id="this-week" className="text-2xl">
          {t.title}
        </h2>
        {week.planned > 0 && (
          <div role="img" aria-label={t.progress(week.completed, week.planned)} className="mt-4 flex gap-2">
            {Array.from({ length: week.planned }, (_, index) => (
              <span
                key={index}
                className={cn(
                  "size-10 rounded-full border-[11px]",
                  index < week.completed ? "border-phase" : "border-raised",
                )}
              />
            ))}
          </div>
        )}
        <p className="mt-4 text-lg font-semibold">
          {week.planned > 0 && `${t.done(week.completed)} `}
          {trainingText(week)}
        </p>
        {week.rest_days.length > 0 && (
          <p className="mt-1 text-muted-foreground">
            {t.restAhead(week.rest_days.map((day) => (day === date ? t.today : formatDate(day, "weekday"))).join(", "))}
          </p>
        )}
      </div>
      <ul className="divide-y divide-border">
        {links.map((link) => (
          <li key={link.title}>
            <Link to={link.to} className="group flex min-h-16 items-center justify-between gap-4 py-3">
              <span>
                <span className="block font-semibold group-hover:underline">{link.title}</span>
                <span className="block text-sm text-muted-foreground">{link.body}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
