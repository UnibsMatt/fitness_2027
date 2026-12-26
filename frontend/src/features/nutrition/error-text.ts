import { ApiError } from "@/services/client";

/** The server's own words when it answered on purpose, otherwise the fallback. */
export function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError && error.status >= 400 && error.status < 500 && error.message
    ? error.message
    : fallback;
}
