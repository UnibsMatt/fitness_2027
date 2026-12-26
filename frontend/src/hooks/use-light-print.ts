import { useEffect } from "react";

/** Paper is white: switch to the light theme while printing, then put the reader's theme back. */
export function useLightPrint() {
  useEffect(() => {
    const root = document.documentElement;
    let theme: string | undefined;
    const before = () => {
      theme = root.dataset.theme;
      root.dataset.theme = "light";
    };
    const after = () => {
      if (theme) root.dataset.theme = theme;
      else delete root.dataset.theme;
    };
    window.addEventListener("beforeprint", before);
    window.addEventListener("afterprint", after);
    return () => {
      window.removeEventListener("beforeprint", before);
      window.removeEventListener("afterprint", after);
    };
  }, []);
}
