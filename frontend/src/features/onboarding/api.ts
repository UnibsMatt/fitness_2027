import { saveProfile } from "@/features/profile/api";
import { api, ApiError } from "@/services/client";
import type { Challenge, ProfileInput } from "@/types/api";

export type StartChoice = "this_week" | "next_monday";

/** Safe to repeat: the profile is replaced, and a challenge that already started counts as done. */
export async function finishOnboarding({ profile, start }: { profile: ProfileInput; start: StartChoice }): Promise<void> {
  await saveProfile(profile);
  try {
    await api.post<Challenge>("/challenges", { start });
  } catch (error) {
    if (!(error instanceof ApiError && error.status === 409)) throw error;
  }
}
