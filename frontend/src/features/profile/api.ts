import { api } from "@/services/client";
import type { Profile, ProfileInput, ReminderKind } from "@/types/api";
import type { Locale } from "@/i18n";

export const saveProfile = (body: ProfileInput) => api.put<Profile>("/profile", body);
export const saveReminders = (body: Partial<Record<ReminderKind, boolean>>) => api.patch<Profile>("/profile/reminders", body);
export const saveLocale = (locale: Locale) => api.put("/users/me/locale", { locale });
export const changePassword = (body: { current_password: string; new_password: string }) => api.post("/users/me/password", body);
export const deleteAccount = (body: { password: string }) => api.delete("/users/me", body);
