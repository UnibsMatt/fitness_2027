import type { Exercise } from "@/types/api";
import { trainingText } from "../messages";

/** Movement patterns as the catalogue names them, in words people use. */
export const PATTERN_LABELS: Record<string, string> = trainingText.patterns;

/** "pullup_bar" -> "Pullup bar" */
const humanize = (key: string) => key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ");

export const patternLabel = (pattern: string) => PATTERN_LABELS[pattern] ?? humanize(pattern);

export const levelLabel = (level: Exercise["level"]) => trainingText.levels[level];

const EQUIPMENT: Record<string, string> = trainingText.equipment;

/** "dumbbells/kettlebell" means either one will do. */
export function equipmentText(equipment: string[]): string {
  if (equipment.length === 0) return trainingText.equipment.none;
  const name = (key: string) => EQUIPMENT[key] ?? key.replaceAll("_", " ");
  const text = equipment.map((item) => item.split("/").map(name).join(trainingText.equipment.or)).join(", ");
  return humanize(text);
}
