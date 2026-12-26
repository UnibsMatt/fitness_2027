import { useState } from "react";

const KEY = "fp-prep-start";

/** Remembered on this device, so a locked phone or a reload keeps the times on screen. */
export function useStartTime(): [string, (time: string) => void] {
  const [time, setTime] = useState(() => localStorage.getItem(KEY) ?? "10:00");
  const change = (next: string) => {
    if (!/^\d{2}:\d{2}$/.test(next)) return;
    localStorage.setItem(KEY, next);
    setTime(next);
  };
  return [time, change];
}
