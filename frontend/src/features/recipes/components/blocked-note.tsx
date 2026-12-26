import { Ban } from "lucide-react";
import { Link } from "react-router";

import { recipesText } from "../messages";

export function BlockedNote({ reasons }: { reasons: string[] }) {
  if (reasons.length === 0) return null;
  return (
    <div role="note" className="flex gap-3 rounded-card border-2 border-input bg-card p-4">
      <Ban aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">{recipesText.blocked.title}</p>
        <p>{reasons.join(", ")}</p>
        <p className="text-sm text-muted-foreground">
          {recipesText.blocked.body}{" "}
          <Link to="/nutrition/exclusions" className="inline-flex min-h-11 items-center underline underline-offset-4">
            {recipesText.blocked.see}
          </Link>
        </p>
      </div>
    </div>
  );
}
