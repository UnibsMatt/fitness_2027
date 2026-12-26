import { QueryClient } from "@tanstack/react-query";
import { ApiError, onSignedOut } from "@/services/client";

/** Retry only what can fix itself: a lost connection or a server hiccup. */
function shouldRetry(failures: number, error: Error): boolean {
  const temporary = error instanceof ApiError && (error.status === 0 || error.status >= 500);
  return temporary && failures < 2;
}

export function createQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: shouldRetry, staleTime: 30_000 } },
  });
  onSignedOut(() => endSession(client));
  return client;
}

/** Forgets everything about the account. The guards then show the login page. */
export function endSession(client: QueryClient): void {
  client.setQueryData(["user"], null);
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== "user" });
}
