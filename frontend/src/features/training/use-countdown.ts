import { useCallback, useEffect, useRef, useState } from "react";

interface CountdownState {
  /** Wall-clock end, so a locked phone or a throttled tab cannot slow it down. Null while paused. */
  endsAt: number | null;
  /** What is left while paused. */
  leftMs: number;
  totalMs: number;
}

export interface Countdown {
  leftMs: number;
  totalMs: number;
  running: boolean;
  done: boolean;
  start: () => void;
  pause: () => void;
  extend: (seconds: number) => void;
  reset: () => void;
}

const TICK_MS = 250;

export function useCountdown(seconds: number, autoStart: boolean, onDone?: () => void): Countdown {
  const [now, setNow] = useState(() => Date.now());
  const [state, setState] = useState<CountdownState>(() => ({
    endsAt: autoStart ? Date.now() + seconds * 1000 : null,
    leftMs: seconds * 1000,
    totalMs: seconds * 1000,
  }));
  const { endsAt } = state;

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (endsAt === null) return;
    let fired = false;
    const tick = () => {
      const time = Date.now();
      setNow(time);
      if (time < endsAt || fired) return;
      fired = true;
      setState((current) => ({ ...current, endsAt: null, leftMs: 0 }));
      onDoneRef.current?.();
    };
    const timer = window.setInterval(tick, TICK_MS);
    document.addEventListener("visibilitychange", tick); // catch up as soon as the phone is unlocked
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [endsAt]);

  const leftMs = endsAt === null ? state.leftMs : Math.min(Math.max(endsAt - now, 0), state.totalMs);

  const start = useCallback(() => {
    const time = Date.now();
    setNow(time);
    setState((current) =>
      current.endsAt !== null || current.leftMs === 0 ? current : { ...current, endsAt: time + current.leftMs },
    );
  }, []);

  const pause = useCallback(() => {
    const time = Date.now();
    setState((current) =>
      current.endsAt === null ? current : { ...current, endsAt: null, leftMs: Math.max(current.endsAt - time, 0) },
    );
  }, []);

  const extend = useCallback((extraSeconds: number) => {
    const time = Date.now();
    const extra = extraSeconds * 1000;
    setNow(time);
    setState((current) => {
      if (current.endsAt !== null) {
        return { ...current, endsAt: current.endsAt + extra, totalMs: current.totalMs + extra };
      }
      // Rest was over: asking for more time means resting now.
      if (current.leftMs === 0) return { endsAt: time + extra, leftMs: extra, totalMs: extra };
      return { ...current, leftMs: current.leftMs + extra, totalMs: current.totalMs + extra };
    });
  }, []);

  const reset = useCallback(() => {
    setState({ endsAt: null, leftMs: seconds * 1000, totalMs: seconds * 1000 });
  }, [seconds]);

  return {
    leftMs,
    totalMs: state.totalMs,
    running: endsAt !== null,
    done: endsAt === null && state.leftMs === 0,
    start,
    pause,
    extend,
    reset,
  };
}
