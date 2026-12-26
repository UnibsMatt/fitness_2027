import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import type { ChallengeWeek } from "@/types/api";
import { BarbellProgress } from "./barbell-progress";

const weeksAt = (current: number): ChallengeWeek[] =>
  Array.from({ length: 20 }, (_, index) => {
    const number = index + 1;
    return {
      number,
      phase: Math.floor(index / 4) + 1,
      starts_on: "2026-01-05",
      ends_on: "2026-01-11",
      is_deload: number % 4 === 0,
      status: number < current ? "done" : number === current ? "current" : "upcoming",
      planned: 3,
      completed: 0,
      adaptation: null,
      adaptation_reasons: [],
    };
  });
const plates = (container: HTMLElement) => [...container.querySelectorAll<HTMLElement>("[data-week]")];

it("carries one plate per week, coloured by month, with a smaller one for each deload", () => {
  const { container } = render(<BarbellProgress weeks={weeksAt(7)} />);
  expect(plates(container)).toHaveLength(20);
  expect(plates(container).filter((plate) => plate.dataset.status === "done")).toHaveLength(6);
  expect(plates(container).map((plate) => plate.dataset.phase).join("")).toBe("11112222333344445555");
  expect(plates(container).filter((plate) => plate.dataset.deload).map((plate) => plate.dataset.week)).toEqual(["4", "8", "12", "16", "20"]);
});

it.each([
  [7, "Week 7 of 20, month 2: Consistency. 6 done."],
  [8, "Week 8 of 20, month 2: Consistency, a lighter week. 7 done."],
  [0, "20 weeks. 0 done."],
  [21, "20 weeks. 20 done."],
])("describes week %i in words", (current, name) => {
  render(<BarbellProgress weeks={weeksAt(current)} />);
  expect(screen.getByRole("img", { name })).toBeInTheDocument();
});
