import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endSession } from "@/app/query-client";
import type { Profile } from "@/types/api";
import * as profileApi from "./api";
import { switchLocale } from "@/i18n";
import { profileText, settingsText } from "./messages";

/** The profile shapes workouts, meals and shopping, so everything is fetched again. */
export function useSaveProfile() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: profileApi.saveProfile,
    onSuccess: (profile) => {
      client.setQueryData(["profile"], profile);
      void client.invalidateQueries({ predicate: (query) => !["user", "profile"].includes(String(query.queryKey[0])) });
      toast.success(profileText.saved);
    },
  });
}

export function useSaveReminders() {
  const client = useQueryClient();
  const key = ["profile"];
  return useMutation({
    mutationFn: profileApi.saveReminders,
    scope: { id: "reminders" },
    onMutate: async (changes) => {
      await client.cancelQueries({ queryKey: key });
      client.setQueryData<Profile>(key, (profile) => profile && { ...profile, reminders: { ...profile.reminders, ...changes } });
    },
    onError: (error) => toast.error(settingsText.reminderFailed(error.message)),
    onSettled: () => client.invalidateQueries({ queryKey: key }),
  });
}

/** The account keeps the language first, so a failure changes nothing on screen. */
export function useSaveLocale() {
  return useMutation({
    mutationFn: profileApi.saveLocale,
    onSuccess: (_, locale) => switchLocale(locale),
    onError: (error) => toast.error(settingsText.languageFailed(error.message)),
  });
}

export const useChangePassword = () => useMutation({ mutationFn: profileApi.changePassword });

export function useDeleteAccount() {
  const client = useQueryClient();
  return useMutation({ mutationFn: profileApi.deleteAccount, onSuccess: () => endSession(client) });
}
