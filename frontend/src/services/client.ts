/** The one place that talks to the backend: cookies, CSRF header, a single token refresh and readable errors. */

import { locale, messages } from "@/i18n";

const t = messages(
  {
    offline: "We can't reach Fiveplate. Check your connection and try again.",
    session: "We couldn't confirm your session. Please try again.",
    tooMany: "Too many attempts. Wait a minute and try again.",
    server: "Something went wrong on our side. Please try again.",
  },
  {
    offline: "Non riusciamo a raggiungere Fiveplate. Controlla la connessione e riprova.",
    session: "Non siamo riusciti a confermare la tua sessione. Riprova.",
    tooMany: "Troppi tentativi. Aspetta un minuto e riprova.",
    server: "Qualcosa è andato storto da parte nostra. Riprova.",
  },
);

export class ApiError extends Error {
  readonly status: number; // 0 when the request never reached the server

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

type Params = Record<string, string | number | boolean | null | undefined>;
type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

let refreshing: Promise<boolean> | null = null;
let signedOutHandler: () => void = () => {};

/** Called when the session has ended for good, so the app can show the login page. */
export function onSignedOut(handler: () => void): void {
  signedOutHandler = handler;
}

function csrfCookie(): string {
  const match = /(?:^|;\s*)fp_csrf=([^;]*)/.exec(document.cookie);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

async function send(method: Method, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json", "Accept-Language": locale };
  try {
    if (method !== "GET") {
      if (!csrfCookie()) await fetch("/api/auth/csrf", { credentials: "same-origin" });
      headers["X-CSRF-Token"] = csrfCookie();
    }
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return await fetch(`/api${path}`, {
      method,
      headers,
      credentials: "same-origin",
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, t.offline);
  }
}

/** Requests that fail together share one refresh, because each refresh token works only once. */
function refreshSession(): Promise<boolean> {
  refreshing ??= send("POST", "/auth/refresh")
    .then((response) => {
      if (response.ok) return true;
      if (response.status === 401 || response.status === 403) return false;
      throw new ApiError(response.status, t.session);
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

/** A 401 from these means wrong credentials, not an expired session. */
const NO_REFRESH = ["/auth/login", "/auth/register", "/auth/refresh", "/auth/logout", "/auth/password-reset"];

async function errorFrom(response: Response): Promise<ApiError> {
  const data: unknown = await response.json().catch(() => null);
  const detail = data && typeof data === "object" && "detail" in data ? data.detail : null;
  if (typeof detail === "string") return new ApiError(response.status, detail);
  if (Array.isArray(detail)) {
    const messages = detail.map((item: { msg?: string }) => item.msg?.replace(/^Value error, /, "")).filter(Boolean);
    if (messages.length) return new ApiError(response.status, messages.join(". "));
  }
  if (response.status === 429) return new ApiError(429, t.tooMany);
  return new ApiError(response.status, t.server);
}

async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
  let response = await send(method, path, body);
  if (response.status === 401 && !NO_REFRESH.some((prefix) => path.startsWith(prefix))) {
    if (await refreshSession()) response = await send(method, path, body);
    if (response.status === 401) signedOutHandler();
  }
  if (!response.ok) throw await errorFrom(response);
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

function withQuery(path: string, params?: Params): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
  }
  return query.size ? `${path}?${query}` : path;
}

export const api = {
  get: <T>(path: string, params?: Params) => request<T>("GET", withQuery(path, params)),
  post: <T = void>(path: string, body?: unknown) => request<T>("POST", path, body),
  put: <T = void>(path: string, body?: unknown) => request<T>("PUT", path, body),
  patch: <T = void>(path: string, body?: unknown) => request<T>("PATCH", path, body),
  delete: <T = void>(path: string, body?: unknown) => request<T>("DELETE", path, body),
};
