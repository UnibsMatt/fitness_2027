import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, it, vi } from "vitest";
import { addDays, todayIso } from "@/utils/format";
import { mockApi, reply } from "@/test/mock-api";
import { Wizard } from "./components/wizard";

const yearsAgo = (years: number) => `${Number(todayIso().slice(0, 4)) - years}-01-01`;
const next = () => userEvent.click(screen.getByRole("button", { name: "Continue" }));
const heading = (name: string) => screen.findByRole("heading", { level: 1, name });

function open() {
  const client = new QueryClient();
  client.setQueryData(["user"], { id: "u1", email: "sam@example.com", onboarded: false });
  return { client, ...render(<QueryClientProvider client={client}><Wizard userId="u1" /></QueryClientProvider>) };
}

async function fillAbout(birth: string) {
  await userEvent.type(screen.getByLabelText("First name"), "Sam");
  fireEvent.change(screen.getByLabelText("Date of birth"), { target: { value: birth } });
  await userEvent.type(screen.getByLabelText("Height (cm)"), "178");
}

beforeEach(() => {
  sessionStorage.clear();
  document.cookie = "fp_csrf=t; path=/";
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});

it("stays on the first step and says what is missing", async () => {
  open();
  await next();
  expect(await screen.findByText("Tell us what to call you")).toBeInTheDocument();
  expect(screen.getByText("Enter your date of birth")).toBeInTheDocument();
  expect(screen.getByText("Enter your height in centimetres")).toBeInTheDocument();
  expect(screen.getByLabelText("First name")).toHaveAttribute("aria-invalid", "true");
});

it("turns away someone under 14", async () => {
  open();
  await fillAbout(addDays(todayIso(), -365 * 12));
  await next();
  expect(await screen.findByText(/for people aged 14 and over/)).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("About you");
});

it("hides weight for a minor and waits for a guardian", async () => {
  open();
  expect(screen.getByLabelText("Weight (kg), optional")).toBeInTheDocument();
  await fillAbout(yearsAgo(16));
  expect(screen.queryByLabelText(/Weight/)).not.toBeInTheDocument();
  await next();
  expect(await screen.findByText(/Ask a parent or guardian/)).toBeInTheDocument();
  await userEvent.click(screen.getByRole("checkbox", { name: "My parent or guardian agrees" }));
  await next();
  expect(await heading("Goals and experience")).toBeInTheDocument();
});

it("keeps the step and the answers after a reload", async () => {
  const { unmount } = open();
  await fillAbout(yearsAgo(30));
  await next();
  await heading("Goals and experience");
  await userEvent.click(screen.getByRole("checkbox", { name: "Get stronger" }));
  unmount();
  open();
  expect(await heading("Goals and experience")).toBeInTheDocument();
  expect(screen.getByRole("checkbox", { name: "Get stronger" })).toBeChecked();
  await userEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByLabelText("First name")).toHaveValue("Sam");
});

it("saves the profile, then starts the challenge on the chosen date", async () => {
  let failing = true;
  const calls = mockApi({
    "PUT /profile": {},
    "POST /challenges": () => (failing ? reply(500, { detail: "Try again in a minute." }) : reply(201, {})),
  });
  const { client } = open();
  await fillAbout(yearsAgo(30));
  await next();
  await heading("Goals and experience");
  await userEvent.click(screen.getByRole("checkbox", { name: "Get stronger" }));
  await userEvent.click(screen.getByRole("radio", { name: /New to it/ }));
  await next();
  await heading("Gym and equipment");
  await userEvent.click(screen.getByRole("radio", { name: "At home" }));
  await next();
  await heading("Schedule");
  await userEvent.click(screen.getByRole("radio", { name: "4 days" }));
  await next();
  await heading("Food and allergies");
  await userEvent.click(screen.getByRole("checkbox", { name: "Peanuts" }));
  await userEvent.type(screen.getByLabelText("Food to leave out"), "olives");
  await next();
  await heading("Kitchen");
  await next();
  await heading("Ready to load the bar?");
  await userEvent.click(screen.getByRole("radio", { name: /Next Monday/ }));

  await userEvent.click(screen.getByRole("button", { name: "Start my 20 weeks" }));
  expect(await screen.findByText("Try again in a minute.")).toBeInTheDocument();
  expect(client.getQueryData(["user"])).toMatchObject({ onboarded: false });

  failing = false;
  await userEvent.click(screen.getByRole("button", { name: "Start my 20 weeks" }));
  await waitFor(() => expect(client.getQueryData(["user"])).toMatchObject({ onboarded: true }));
  expect(calls[0]!.body).toMatchObject({
    first_name: "Sam",
    height_cm: 178,
    weight_kg: null,
    goals: ["build_strength"],
    experience: "beginner",
    gym_access: "home",
    equipment: [],
    days_per_week: 4,
    training_weekdays: [0, 1, 3, 4],
    allergies: [{ allergen: "peanuts", kind: "allergy" }],
    exclusions: ["olives"],
  });
  expect(calls.at(-1)).toMatchObject({ path: "/challenges", body: { start: "next_monday" } });
  expect(sessionStorage).toHaveLength(0);
});
