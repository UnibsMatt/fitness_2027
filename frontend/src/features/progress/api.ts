import { api } from "@/services/client";
import type {
  Dashboard,
  ExerciseHistory,
  FinalReport,
  ProgressOverview,
  ReviewInput,
  ReviewScreen,
  WeeklyReview,
} from "@/types/api";

export const getOverview = () => api.get<ProgressOverview>("/progress/overview");
export const getExerciseHistory = (id: string) => api.get<ExerciseHistory>(`/progress/exercises/${id}`);
export const getDashboard = () => api.get<Dashboard>("/progress/dashboard");
export const getReviews = () => api.get<WeeklyReview[]>("/reviews");
export const getReview = (week: number) => api.get<ReviewScreen>(`/reviews/${week}`);
export const submitReview = (week: number, input: ReviewInput) => api.put<ReviewScreen>(`/reviews/${week}`, input);
export const getReport = () => api.get<FinalReport>("/challenges/current/report");
