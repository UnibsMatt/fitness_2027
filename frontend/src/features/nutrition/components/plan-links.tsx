import { ChevronRight } from "lucide-react";
import { Link } from "react-router";

export function PlanLinks({ week }: { week: string }) {
  const links = [
    { to: `/shopping?week=${week}`, title: "Shopping list", body: "Everything this week needs, by aisle" },
    { to: `/prep?week=${week}`, title: "Sunday prep", body: "What to cook ahead, in order" },
    { to: "/recipes", title: "Recipes", body: "Browse, save and add to the week" },
    { to: "/nutrition/exclusions", title: "Allergies and foods to avoid", body: "The rules every meal follows" },
    { to: "/nutrition/lookup", title: "Look up a food", body: "Nutrition and allergens by name or barcode" },
  ];
  return (
    <nav aria-label="Food tools" className="border-t border-border">
      <ul className="grid gap-x-10 sm:grid-cols-2">
        {links.map((link) => (
          <li key={link.to} className="border-b border-border">
            <Link
              to={link.to}
              className="flex min-h-16 items-center justify-between gap-4 py-3 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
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
