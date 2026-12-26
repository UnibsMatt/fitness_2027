import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mockApi, reply } from "@/test/mock-api";
import { api, onSignedOut } from "./client";

const setCsrf = (value: string) => { document.cookie = `fp_csrf=${value}; path=/`; };
const clearCsrf = () => { document.cookie = "fp_csrf=; path=/; max-age=0"; };

beforeEach(() => setCsrf("token-1"));
afterEach(() => {
  clearCsrf();
  onSignedOut(() => {});
});

describe("CSRF", () => {
  it("sends the cookie's value with changes, not with reads", async () => {
    const calls = mockApi({ "GET /profile": {}, "PATCH /shopping/items/1": {} });
    await api.get("/profile");
    await api.patch("/shopping/items/1", { checked: true });
    expect(calls[0]!.csrf).toBeUndefined();
    expect(calls[1]).toMatchObject({ csrf: "token-1", body: { checked: true } });
  });

  it("fetches a token first when there is none", async () => {
    clearCsrf();
    const calls = mockApi({
      "GET /auth/csrf": () => { setCsrf("fresh"); return reply(204); },
      "POST /auth/login": { id: "1" },
    });
    await api.post("/auth/login", {});
    expect(calls.map((call) => call.path)).toEqual(["/auth/csrf", "/auth/login"]);
    expect(calls[1]!.csrf).toBe("fresh");
  });
});

describe("session refresh", () => {
  function expiredSession(refreshStatus: number) {
    let valid = false;
    const guarded = (data: unknown) => () => (valid ? reply(200, data) : reply(401, { detail: "Sign in to continue." }));
    return mockApi({
      "GET /a": guarded("a"),
      "GET /b": guarded("b"),
      "POST /auth/refresh": async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        valid = refreshStatus === 204;
        return reply(refreshStatus, refreshStatus === 204 ? undefined : { detail: "no" });
      },
    });
  }

  it("shares one refresh between requests that fail together, then repeats them", async () => {
    const calls = expiredSession(204);
    await expect(Promise.all([api.get("/a"), api.get("/b")])).resolves.toEqual(["a", "b"]);
    expect(calls.filter((call) => call.path === "/auth/refresh")).toHaveLength(1);
  });

  it("reports the end of the session when the refresh is refused, without looping", async () => {
    const signedOut = vi.fn();
    onSignedOut(signedOut);
    const calls = expiredSession(401);
    await expect(api.get("/a")).rejects.toMatchObject({ status: 401 });
    expect(signedOut).toHaveBeenCalledOnce();
    expect(calls).toHaveLength(2);
  });

  it("does not sign out when the refresh fails for another reason", async () => {
    const signedOut = vi.fn();
    onSignedOut(signedOut);
    expiredSession(503);
    await expect(api.get("/a")).rejects.toMatchObject({ status: 503 });
    expect(signedOut).not.toHaveBeenCalled();
  });

  it("treats a 401 from login as wrong credentials", async () => {
    const calls = mockApi({ "POST /auth/login": () => reply(401, { detail: "Wrong email or password." }) });
    await expect(api.post("/auth/login", {})).rejects.toMatchObject({ status: 401, message: "Wrong email or password." });
    expect(calls).toHaveLength(1);
  });
});

describe("answers", () => {
  it("turns validation lists and lost connections into readable errors", async () => {
    mockApi({ "PUT /profile": () => reply(422, { detail: [{ msg: "Value error, Choose exactly 3 training days" }] }) });
    await expect(api.put("/profile", {})).rejects.toMatchObject({ status: 422, message: "Choose exactly 3 training days" });
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(api.get("/profile")).rejects.toMatchObject({ status: 0, message: expect.stringContaining("connection") });
  });

  it("accepts empty and null bodies and leaves out empty query values", async () => {
    const calls = mockApi({ "DELETE /users/me": () => reply(204), "GET /recipes?q=pasta&max_minutes=0": null });
    await expect(api.delete("/users/me", {})).resolves.toBeUndefined();
    await expect(api.get("/recipes", { q: "pasta", slot: "", favorites: undefined, max_minutes: 0 })).resolves.toBeNull();
    expect(calls).toHaveLength(2);
  });
});
