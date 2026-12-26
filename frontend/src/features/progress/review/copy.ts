import type { Decision } from "@/types/api";

/** The coach's decision, in words that never sound like a verdict on the person. */
export const DECISION_COPY: Record<Decision, { title: string; body: string }> = {
  recover: {
    title: "A lighter week comes next",
    body: "Easing off now is how the work you've done turns into strength.",
  },
  hold: {
    title: "Next week stays the same",
    body: "Repeating a good week is progress. You keep the same plan and let it settle.",
  },
  progress: {
    title: "A small step up next week",
    body: "You're recovering well, so the plan grows a little.",
  },
};
