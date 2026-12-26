import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adultProfile } from "@/test/profile";
import { ageFrom, emptyProfile, profileSchema, sessionLimits, toForm, toInput, type ProfileForm } from "./schema";

beforeEach(() => { vi.useFakeTimers({ now: new Date(2026, 11, 26, 9), toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); });

const adult = toForm(adultProfile);
function errorsOf(changes: Partial<ProfileForm>, base: Partial<ProfileForm> = adult) {
  const result = profileSchema.safeParse({ ...base, ...changes });
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [issue.path[0], issue.message]));
}

describe("age", () => {
  it("counts full years, birthday included", () => {
    expect(ageFrom("2012-12-26")).toBe(14);
    expect(ageFrom("2012-12-27")).toBe(13);
    expect(ageFrom("")).toBeNull();
  });

  it("turns away under-14s kindly", () => {
    expect(errorsOf({ date_of_birth: "2012-12-27", guardian_confirmed: true }).date_of_birth).toMatch(/aged 14 and over.*great way to get strong/);
  });

  it.each(["2012-12-26", "2008-12-27"])("needs a guardian's agreement when born %s", (date_of_birth) => {
    expect(errorsOf({ date_of_birth })).toHaveProperty("guardian_confirmed");
    expect(errorsOf({ date_of_birth, guardian_confirmed: true })).toEqual({});
  });

  it("asks nothing extra from the 18th birthday", () => {
    expect(errorsOf({ date_of_birth: "2008-12-26" })).toEqual({});
  });

  it("rejects impossible years", () => {
    expect(errorsOf({ date_of_birth: "2027-01-01" })).toHaveProperty("date_of_birth");
    expect(errorsOf({ date_of_birth: "1900-01-01" })).toHaveProperty("date_of_birth");
  });

  it("asks for the guardian even while later steps are empty", () => {
    expect(errorsOf({ date_of_birth: "2010-01-01" }, emptyProfile())).toHaveProperty("guardian_confirmed");
  });
});

it("needs as many training days as sessions a week, and at least one goal", () => {
  expect(errorsOf({ training_weekdays: [0, 2], goals: [] })).toMatchObject({
    training_weekdays: expect.any(String),
    goals: expect.any(String),
  });
});

describe("what is sent", () => {
  it("never includes a minor's weight", () => {
    const sent = toInput({ ...adult, date_of_birth: "2010-01-01", guardian_confirmed: true, weight_kg: 60 });
    expect(sent).toMatchObject({ weight_kg: null, guardian_confirmed: true });
  });

  it("includes a food typed but not added, and only profile fields", () => {
    const sent = toInput({ ...adult, exclusion_draft: " Olives " });
    expect(sent.exclusions).toEqual(["mushrooms", "olives"]);
    for (const extra of ["exclusion_draft", "policy", "reminders", "age"]) expect(sent).not.toHaveProperty(extra);
  });
});

describe("session length", () => {
  it.each<[string, Parameters<typeof sessionLimits>[0], number, number]>([
    ["an adult at a gym", { date_of_birth: "1994-03-02", gym_access: "full_gym" }, 90, 120],
    ["an adult who also uses a gym", { date_of_birth: "1994-03-02", gym_access: "both" }, 90, 120],
    ["an adult at home", { date_of_birth: "1994-03-02", gym_access: "home" }, 30, 120],
    ["a minor", { date_of_birth: "2008-12-27", gym_access: "full_gym" }, 30, 90],
    ["someone turning 18 today", { date_of_birth: "2008-12-26", gym_access: "full_gym" }, 90, 120],
    ["someone of 64", { date_of_birth: "1961-12-27", gym_access: "full_gym" }, 90, 120],
    ["someone of 65", { date_of_birth: "1961-12-26", gym_access: "full_gym" }, 30, 90],
    ["a health condition", { date_of_birth: "1994-03-02", gym_access: "full_gym", needs_professional_review: true }, 30, 90],
    ["a year still being typed", { date_of_birth: "0199-03-02", gym_access: "full_gym" }, 90, 120],
  ])("is limited for %s", (_, answers, min, max) => {
    expect(sessionLimits(answers)).toEqual({ min, max });
  });

  it("refuses a length outside the limits", () => {
    expect(errorsOf({ session_minutes: 60 })).toHaveProperty("session_minutes");
    expect(errorsOf({ session_minutes: 120 })).toEqual({});
    expect(errorsOf({ session_minutes: 60, gym_access: "home" })).toEqual({});
    expect(errorsOf({ session_minutes: 105, needs_professional_review: true })).toHaveProperty("session_minutes");
  });
});
