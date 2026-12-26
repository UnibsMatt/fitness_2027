import { emptyProfile, type ProfileForm } from "@/features/profile/schema";

export interface Draft {
  step: number;
  values: Partial<ProfileForm>;
}

/** Kept for this browser tab only, per account: the answers include health and birth data. */
const keyFor = (userId: string) => `fiveplate-onboarding-${userId}`;

export function loadDraft(userId: string): Draft {
  const empty: Draft = { step: 0, values: emptyProfile() };
  try {
    const saved = JSON.parse(sessionStorage.getItem(keyFor(userId)) ?? "null") as Draft | null;
    return saved ? { step: saved.step, values: { ...empty.values, ...saved.values } } : empty;
  } catch {
    return empty;
  }
}

export function saveDraft(userId: string, draft: Draft): void {
  try {
    sessionStorage.setItem(keyFor(userId), JSON.stringify(draft));
  } catch {
    // Storage can be blocked; the wizard still works without it.
  }
}

export function clearDraft(userId: string): void {
  try {
    sessionStorage.removeItem(keyFor(userId));
  } catch {
    // Nothing was stored.
  }
}
