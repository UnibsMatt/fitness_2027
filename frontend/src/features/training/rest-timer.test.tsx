import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { RestTimer } from "./rest-timer";

const click = (name: string) => fireEvent.click(screen.getByRole("button", { name }));
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const unlockPhoneAt = (time: string) => {
  vi.setSystemTime(new Date(time)); // moves the clock without running any interval
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
};

describe("RestTimer", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2027-01-04T10:00:00"));
  });
  afterEach(() => {
    vi.useRealTimers();
    Reflect.deleteProperty(navigator, "vibrate");
  });

  it("waits for start, then counts down", () => {
    render(<RestTimer seconds={90} />);
    advance(5000);
    expect(screen.getByText("1:30")).toBeInTheDocument();
    click("Start rest");
    advance(10_000);
    expect(screen.getByText("1:20")).toBeInTheDocument();
  });

  it("follows the clock while the phone was locked", () => {
    const onDone = vi.fn();
    render(<RestTimer seconds={90} onDone={onDone} autoStart />);
    unlockPhoneAt("2027-01-04T10:01:00");
    expect(screen.getByText("0:30")).toBeInTheDocument();
    unlockPhoneAt("2027-01-04T10:05:00");
    expect(screen.getByText("0:00")).toBeInTheDocument();
    advance(5000);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("pauses, extends, resumes and resets", () => {
    render(<RestTimer seconds={60} autoStart />);
    advance(20_000);
    click("Pause rest");
    advance(30_000);
    expect(screen.getByText("0:40")).toBeInTheDocument();
    click("Add 15 seconds");
    expect(screen.getByText("0:55")).toBeInTheDocument();
    click("Start rest");
    advance(5000);
    click("Add 15 seconds");
    expect(screen.getByText("1:05")).toBeInTheDocument();
    click("Reset rest");
    advance(5000);
    expect(screen.getByText("1:00")).toBeInTheDocument();
  });

  it("announces the end and vibrates once", () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, "vibrate", { value: vibrate, configurable: true });
    render(<RestTimer seconds={3} autoStart />);
    advance(10_000);
    expect(screen.getByText("Rest is over")).toHaveAttribute("aria-live", "polite");
    expect(vibrate).toHaveBeenCalledTimes(1);
  });

  it("rests again when time is added after the end", () => {
    render(<RestTimer seconds={3} autoStart />);
    advance(4000);
    click("Add 15 seconds");
    advance(5000);
    expect(screen.getByText("0:10")).toBeInTheDocument();
  });
});
