import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, expect, it, vi } from "vitest";
import { mockApi } from "@/test/mock-api";
import { adultProfile } from "@/test/profile";

afterEach(() => localStorage.clear());

it("shows the profile in Italian when Italian is chosen", async () => {
  localStorage.setItem("fiveplate-locale", "it");
  vi.resetModules(); // the language is read when the app loads
  const { ProfilePage } = await import("./profile-page");
  mockApi({ "GET /profile": adultProfile });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter><ProfilePage /></MemoryRouter>
    </QueryClientProvider>,
  );
  expect(await screen.findByRole("heading", { level: 1, name: "Profilo" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: "In palestra" })).toBeChecked();
  expect(screen.getByRole("checkbox", { name: "Lun" })).toBeChecked();
  expect(screen.getByRole("group", { name: /Quanto dura un allenamento/ })).toHaveAccessibleDescription(
    "Ogni allenamento comprende riscaldamento, pesi, addominali, cardio e stretching.",
  );
  expect(document.documentElement.lang).toBe("it");
});
