import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

import { nutritionText } from "../messages";

export function PlanLinks({ week }: { week: string }) {
  const text = nutritionText.planLinks;
  const links = [
    { to: `/shopping?week=${week}`, ...text.shopping },
    { to: `/prep?week=${week}`, ...text.prep },
    { to: "/recipes", ...text.recipes },
    { to: "/nutrition/exclusions", ...text.exclusions },
    { to: "/nutrition/lookup", ...text.lookup },
  ];
  return (
    <nav aria-label={text.label} className="border-t border-border">
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.to} className="border-b border-border">
            <Link
              to={link.to}
              className="flex min-h-16 items-center justify-between gap-4 py-3 hover:underline"
            >
              <span>
                <span className="block font-semibold">{link.title}</span>
                <span className="block text-sm text-muted-foreground">{link.body}</span>
              </span>
              <ChevronRight aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
