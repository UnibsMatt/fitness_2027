import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/client";
import type { Profile } from "@/types/api";

export function useProfile() {
  return useQuery({ queryKey: ["profile"], queryFn: () => api.get<Profile>("/profile"), staleTime: 5 * 60_000 });
}
