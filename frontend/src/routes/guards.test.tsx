import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { beforeEach, expect, it } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { mockApi, reply } from "@/test/mock-api";
import { GuestOnly, NeedsOnboarding, SignedIn } from "./guards";

const user = (onboarded: boolean) => ({ id: "1", email: "sam@example.com", onboarded });
const visitor = { "GET /users/me": () => reply(401, {}), "POST /auth/refresh": () => reply(401, {}) };

function open(path: string) {
  const client = createQueryClient();
  client.setDefaultOptions({ queries: { retry: false, staleTime: 30_000 } });
  const router = createMemoryRouter(
    [
      { element: <GuestOnly />, children: [{ path: "/login", element: "Login page" }] },
      { element: <NeedsOnboarding />, children: [{ path: "/onboarding", element: "Onboarding page" }] },
      { element: <SignedIn />, children: [{ path: "/", element: "Today page" }, { path: "/shopping", element: "Shopping page" }] },
    ],
    { initialEntries: [path] },
  );
  render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>);
  return { client, router };
}

beforeEach(() => { document.cookie = "fp_csrf=t; path=/"; });

it("sends a visitor to login, then back to the page they wanted", async () => {
  mockApi(visitor);
  const { client, router } = open("/shopping?week=2026-12-21");
  expect(await screen.findByText("Login page")).toBeInTheDocument();
  client.setQueryData(["user"], user(true));
  expect(await screen.findByText("Shopping page")).toBeInTheDocument();
  expect(router.state.location.search).toBe("?week=2026-12-21");
});

it.each(["/", "/login"])("sends a user without a profile from %s to onboarding", async (path) => {
  mockApi({ "GET /users/me": user(false) });
  open(path);
  expect(await screen.findByText("Onboarding page")).toBeInTheDocument();
});

it.each(["/login", "/onboarding"])("sends an onboarded user from %s to today", async (path) => {
  mockApi({ "GET /users/me": user(true) });
  open(path);
  expect(await screen.findByText("Today page")).toBeInTheDocument();
});

it("offers a retry instead of login when the server is unreachable", async () => {
  let working = false;
  mockApi({ "GET /users/me": () => (working ? reply(200, user(true)) : reply(502)) });
  open("/");
  const retry = await screen.findByRole("button", { name: "Try again" });
  working = true;
  await userEvent.click(retry);
  expect(await screen.findByText("Today page")).toBeInTheDocument();
});
