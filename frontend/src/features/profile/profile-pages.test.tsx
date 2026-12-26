import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";
import { createQueryClient } from "@/app/query-client";
import { mockApi, reply } from "@/test/mock-api";
import { adultProfile } from "@/test/profile";
import type { ProfileInput } from "@/types/api";
import { ProfilePage } from "./profile-page";
import { SettingsPage } from "./settings-page";

const account = { "GET /users/me": { id: "1", email: "sam@example.com", onboarded: true }, "GET /profile": adultProfile };

function open(page: ReactElement) {
  const client = createQueryClient();
  render(<QueryClientProvider client={client}><MemoryRouter>{page}</MemoryRouter></QueryClientProvider>);
  return client;
}

beforeEach(() => { document.cookie = "fp_csrf=t; path=/"; });

describe("profile", () => {
  it("saves a change and keeps everything else as it was", async () => {
    const calls = mockApi({ ...account, "PUT /profile": ({ body }) => reply(200, { ...adultProfile, ...(body as ProfileInput) }) });
    open(<ProfilePage />);
    const name = await screen.findByLabelText("First name");
    const save = screen.getByRole("button", { name: "Save profile" });
    expect(save).toBeDisabled();
    await userEvent.clear(name);
    await userEvent.type(name, "Samira");
    await userEvent.click(save);
    expect(await screen.findByText("Everything is saved.")).toBeInTheDocument();

    const { age, reminders, policy, ...input } = adultProfile;
    expect(calls.find((call) => call.method === "PUT")!.body).toEqual({ ...input, first_name: "Samira" });
    expect(save).toBeDisabled();
  });

  it("does not send answers that don't fit together", async () => {
    const calls = mockApi(account);
    open(<ProfilePage />);
    await userEvent.click(await screen.findByRole("checkbox", { name: "Sun" }));
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Choose as many days as you want to train each week")).toBeInTheDocument();
    expect(calls.some((call) => call.method === "PUT")).toBe(false);
  });

  it("shows the server's reason and keeps the edits when saving fails", async () => {
    mockApi({ ...account, "PUT /profile": () => reply(400, { detail: "Check your date of birth." }) });
    open(<ProfilePage />);
    await userEvent.type(await screen.findByLabelText("First name"), "my");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Check your date of birth.")).toBeInTheDocument();
    expect(screen.getByLabelText("First name")).toHaveValue("Sammy");
  });

  it("shows a minor's notices and no weight field", async () => {
    const minor = {
      ...adultProfile,
      date_of_birth: `${new Date().getFullYear() - 16}-01-01`,
      guardian_confirmed: true,
      weight_kg: null,
      policy: { is_minor: true, show_energy: false, allow_body_metrics: false, notices: ["Train with a qualified coach."] },
    };
    mockApi({ ...account, "GET /profile": minor });
    open(<ProfilePage />);
    expect(await screen.findByText("Train with a qualified coach.")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Weight/)).not.toBeInTheDocument();
  });
});

describe("settings", () => {
  it("switches a reminder at once and puts it back when saving fails", async () => {
    let answer: (response: Response) => void = () => {};
    const calls = mockApi({ ...account, "PATCH /profile/reminders": () => new Promise<Response>((resolve) => { answer = resolve; }) });
    open(<SettingsPage />);
    const reminder = await screen.findByRole("switch", { name: "Sunday prep" });
    await userEvent.click(reminder);
    await waitFor(() => expect(reminder).not.toBeChecked());
    expect(calls.find((call) => call.method === "PATCH")!.body).toEqual({ sunday_prep: false });
    answer(reply(500, { detail: "Down" }));
    await waitFor(() => expect(reminder).toBeChecked());
  });

  it("changes the password only when the new one is long enough", async () => {
    const calls = mockApi({ ...account, "POST /users/me/password": () => reply(204) });
    open(<SettingsPage />);
    await userEvent.type(screen.getByLabelText("Current password"), "old password");
    await userEvent.type(screen.getByLabelText("New password"), "short");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    expect(await screen.findByText("Use at least 10 characters")).toBeInTheDocument();
    expect(calls.some((call) => call.method === "POST")).toBe(false);
    await userEvent.type(screen.getByLabelText("New password"), " but longer");
    await userEvent.click(screen.getByRole("button", { name: "Change password" }));
    await waitFor(() => expect(screen.getByLabelText("New password")).toHaveValue(""));
    expect(calls.at(-1)!.body).toEqual({ current_password: "old password", new_password: "short but longer" });
  });

  it("deletes the account after the right password and forgets the user", async () => {
    mockApi({
      ...account,
      "DELETE /users/me": ({ body }) =>
        (body as { password: string }).password === "right one" ? reply(204) : reply(403, { detail: "That password is not right." }),
    });
    const client = open(<SettingsPage />);
    await userEvent.click(screen.getByRole("button", { name: "Delete account" }));
    const dialog = within(await screen.findByRole("dialog"));
    const confirm = dialog.getByRole("button", { name: "Delete everything" });
    expect(confirm).toBeDisabled();
    await userEvent.type(dialog.getByLabelText("Your password"), "wrong");
    await userEvent.click(confirm);
    expect(await dialog.findByText("That password is not right.")).toBeInTheDocument();
    await userEvent.clear(dialog.getByLabelText("Your password"));
    await userEvent.type(dialog.getByLabelText("Your password"), "right one");
    await userEvent.click(confirm);
    await waitFor(() => expect(client.getQueryData(["user"])).toBeNull());
  });

  it("keeps the user signed in when signing out fails", async () => {
    let working = false;
    mockApi({ ...account, "POST /auth/logout": () => reply(working ? 204 : 500) });
    const client = open(<SettingsPage />);
    await screen.findByText("Signed in as sam@example.com");
    const signOut = screen.getByRole("button", { name: "Sign out" });
    await userEvent.click(signOut);
    await waitFor(() => expect(signOut).toBeEnabled());
    expect(client.getQueryData(["user"])).not.toBeNull();
    working = true;
    await userEvent.click(signOut);
    await waitFor(() => expect(client.getQueryData(["user"])).toBeNull());
  });
});
