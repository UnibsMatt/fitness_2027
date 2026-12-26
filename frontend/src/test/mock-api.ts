import { vi } from "vitest";

export interface ApiCall {
  method: string;
  path: string;
  body: unknown;
  csrf: string | undefined;
}
type Handler = ((call: ApiCall) => Response | Promise<Response>);
type Reply = Handler | object | null;

export function reply(status: number, body?: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), { status });
}

/** Answers fetch from a table like {"GET /profile": data}. An unlisted request fails loudly. Returns the calls made. */
export function mockApi(routes: Record<string, Reply>): ApiCall[] {
  const calls: ApiCall[] = [];
  vi.stubGlobal("fetch", async (url: string, init: RequestInit = {}) => {
    const call: ApiCall = {
      method: init.method ?? "GET",
      path: url.replace(/^\/api/, ""),
      body: init.body ? JSON.parse(String(init.body)) : undefined,
      csrf: (init.headers as Record<string, string> | undefined)?.["X-CSRF-Token"],
    };
    calls.push(call);
    const key = `${call.method} ${call.path}`;
    if (!(key in routes)) return reply(500, { detail: `Unexpected request: ${key}` });
    const route = routes[key];
    return typeof route === "function" ? (route as Handler)(call) : reply(200, route);
  });
  return calls;
}
