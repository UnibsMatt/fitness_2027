import { api } from "@/services/client";
import type { PrepPlan } from "@/types/api";

export const getPrepPlan = (week: string) => api.get<PrepPlan | null>("/meal-plans/prep", { week });
export const checkTask = (id: string, checked: boolean) =>
  api.patch<PrepPlan>(`/meal-plans/prep/tasks/${encodeURIComponent(id)}`, { checked });
