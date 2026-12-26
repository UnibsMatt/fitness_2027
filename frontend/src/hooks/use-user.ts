import { useQuery } from "@tanstack/react-query";
import { api, ApiError } from "@/services/client";
import type { User } from "@/types/api";

async function getUser(): Promise<User | null> {
  try {
    return await api.get<User>("/users/me");
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** The signed-in user, or null for a visitor. */
export function useUser() {
  return useQuery({ queryKey: ["user"], queryFn: getUser, staleTime: Infinity });
}
