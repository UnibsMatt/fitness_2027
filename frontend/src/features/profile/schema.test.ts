import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { adultProfile } from "@/test/profile";
import { ageFrom, emptyProfile, profileSchema, toForm, toInput, type ProfileForm } from "./schema";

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
