import { Info } from "lucide-react";
import { trainingText } from "../messages";

export function Notices({ notices }: { notices: string[] }) {
  if (notices.length === 0) return null;
  return (
    <ul aria-label={trainingText.workout.notices} className="space-y-2 rounded-card border bg-card p-4">
      {notices.map((notice) => (
        <li key={notice} className="flex gap-3">
          <Info aria-hidden className="mt-0.5 size-5 shrink-0" />
          {notice}
        </li>
      ))}
    </ul>
  );
}
