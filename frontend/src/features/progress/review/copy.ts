import type { Decision } from "@/types/api";
import { progressText } from "../messages";

/** The coach's decision, in words that never sound like a verdict on the person. */
export const DECISION_COPY: Record<Decision, { title: string; body: string }> = progressText.decision;
