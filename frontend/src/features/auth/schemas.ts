import { z } from "zod";
import { validationText as t } from "./messages";

const email = z.email(t.email);
export const newPassword = z.string().min(10, t.tooShort).max(128, t.tooLong);

export const loginSchema = z.object({ email, password: z.string().min(1, t.enterPassword) });
export const registerSchema = z.object({ email, password: newPassword });
export const forgotSchema = z.object({ email });
export const resetSchema = z
  .object({ password: newPassword, repeat: z.string() })
  .refine((values) => values.password === values.repeat, { path: ["repeat"], message: t.mismatch });
