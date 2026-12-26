import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { endSession } from "@/app/query-client";
import type { User } from "@/types/api";
import * as authApi from "./api";
import { authText } from "./messages";

/** On success the guest guard sees the user and moves on. */
function useSignIn(mutationFn: (body: authApi.Credentials) => Promise<User>) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: (user) => client.setQueryData(["user"], user) });
}

export const useLogin = () => useSignIn(authApi.login);
export const useRegister = () => useSignIn(authApi.register);
export const useRequestReset = () => useMutation({ mutationFn: authApi.requestReset });
export const useConfirmReset = () => useMutation({ mutationFn: authApi.confirmReset });

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: authApi.logout,
    onSuccess: () => endSession(client),
    onError: (error) => toast.error(authText.stillSignedIn(error.message)),
  });
}
