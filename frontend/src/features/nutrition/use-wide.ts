import { useSyncExternalStore } from "react";

const QUERY = "(min-width: 1200px)";
const list = () => (typeof window.matchMedia === "function" ? window.matchMedia(QUERY) : null);

function subscribe(onChange: () => void) {
  const media = list();
  media?.addEventListener("change", onChange);
  return () => media?.removeEventListener("change", onChange);
}

/** Whether seven days fit side by side. Below that, one day is shown at a time. */
export const useWide = () => useSyncExternalStore(subscribe, () => list()?.matches ?? false);
