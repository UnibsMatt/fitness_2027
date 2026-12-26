import type { Exercise } from "@/types/api";

/** Movement patterns as the catalogue names them, in words people use. */
export const PATTERN_LABELS: Record<string, string> = {
  squat: "Squat",
  lunge: "Lunge",
  hinge: "Hip hinge",
  knee_flexion: "Leg curl",
  push_h: "Horizontal push",
  push_v: "Overhead push",
  pull_h: "Row",
  pull_v: "Vertical pull",
  shoulders_iso: "Shoulders",
  arms: "Arms",
  core: "Core",
  conditioning: "Conditioning",
  mobility: "Mobility",
};

const LEVEL_LABELS = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" } as const;

/** "pullup_bar" -> "Pullup bar" */
const humanize = (key: string) => key.charAt(0).toUpperCase() + key.slice(1).replaceAll("_", " ");

export const patternLabel = (pattern: string) => PATTERN_LABELS[pattern] ?? humanize(pattern);

export const levelLabel = (level: Exercise["level"]) => LEVEL_LABELS[level];

/** "dumbbells/kettlebell" means either one will do. */
export function equipmentText(equipment: string[]): string {
  if (equipment.length === 0) return "No equipment";
  const text = equipment.map((item) => item.replaceAll("/", " or ").replaceAll("_", " ")).join(", ");
  return humanize(text);
}
