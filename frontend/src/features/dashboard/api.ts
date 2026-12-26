import { api } from "@/services/client";
import type { DailyLog, Dashboard } from "@/types/api";

export type LogChange = Partial<Omit<DailyLog, "date">>;

export const getDashboard = () => api.get<Dashboard>("/progress/dashboard");
/** Fields left out keep their saved value. */
export const saveLog = (date: string, change: LogChange) => api.put<DailyLog>(`/progress/logs/${date}`, change);
