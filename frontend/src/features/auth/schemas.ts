import { z } from "zod";

const email = z.email("Enter an email address, like name@example.com");
export const newPassword = z.string().min(10, "Use at least 10 characters").max(128, "Use at most 128 characters");

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") });
export const registerSchema = z.object({ email, password: newPassword });
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password: newPassword, repeat: z.string() })
  .refine((values) => values.password === values.repeat, { path: ["repeat"], message: "The two passwords don't match" });
