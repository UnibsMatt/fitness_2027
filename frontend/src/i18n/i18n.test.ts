import { afterEach, expect, it, vi } from "vitest";

afterEach(() => localStorage.clear());

async function load(saved?: "en" | "it") {
  if (saved) localStorage.setItem("fiveplate-locale", saved);
  vi.resetModules(); // the language is read when the module loads
  return import("./index");
}

function stubReload() {
  const reload = vi.fn();
  vi.stubGlobal("location", { ...window.location, reload });
  return reload;
}

it.each([
  ["en", "1 day", "3 days", "1,234.5"],
  ["it", "1 giorno", "3 giorni", "1234,5"],
] as const)("counts and picks texts in %s", async (language, one, many, number) => {
  const { messages, plural, formatNumber, locale } = await load(language);
  const t = messages({ day: "day", days: "days" }, { day: "giorno", days: "giorni" });
  expect(locale).toBe(language);
  expect(plural(1, t.day, t.days)).toBe(one);
  expect(plural(3, t.day, t.days)).toBe(many);
  expect(formatNumber(1234.5)).toBe(number);
});

it("remembers a choice and reloads only for another language", async () => {
  const reload = stubReload();
  const { switchLocale, hasPendingLocale } = await load("en");
  expect(switchLocale("en")).toBe(true);
  expect(reload).not.toHaveBeenCalled();
  switchLocale("it", { pending: true });
  expect(localStorage.getItem("fiveplate-locale")).toBe("it");
  expect(hasPendingLocale()).toBe(true);
  expect(reload).toHaveBeenCalledOnce();
  switchLocale("it");
  expect(hasPendingLocale()).toBe(false);
});

it("does not reload when the choice can't be stored", async () => {
  const reload = stubReload();
  const { switchLocale } = await load("en");
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("blocked");
  });
  expect(switchLocale("it")).toBe(false);
  expect(reload).not.toHaveBeenCalled();
});
