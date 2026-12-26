import { Ban } from "lucide-react";
import { Link } from "react-router";

export function BlockedNote({ reasons }: { reasons: string[] }) {
  if (reasons.length === 0) return null;
  return (
    <div role="note" className="flex gap-3 rounded-card border-2 border-input bg-card p-4">
      <Ban aria-hidden className="mt-0.5 size-5 shrink-0" />
      <div>
        <p className="font-semibold">This recipe breaks your rules</p>
        <p>{reasons.join(", ")}</p>
        <p className="text-sm text-muted-foreground">
          You can read it, but it won't go on your plan.{" "}
          <Link to="/nutrition/exclusions" className="inline-flex min-h-11 items-center underline underline-offset-4">
            See your rules
          </Link>
        </p>
      </div>
    </div>
  );
}
