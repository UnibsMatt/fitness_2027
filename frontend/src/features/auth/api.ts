import { api } from "@/services/client";
import type { User } from "@/types/api";

export interface Credentials {
  email: string;
  password: string;
}

export const login = (body: Credentials) => api.post<User>("/auth/login", body);
export const register = (body: Credentials) => api.post<User>("/auth/register", body);
export const logout = () => api.post("/auth/logout");
export const requestReset = (body: { email: string }) => api.post<unknown>("/auth/password-reset", body);
export const confirmReset = (body: { token: string; password: string }) => api.post("/auth/password-reset/confirm", body);
