import { Toaster as Sonner } from "sonner";
import { useTheme } from "@/hooks/use-theme";

export function Toaster() {
  const { theme } = useTheme();
  return (
    <Sonner
      theme={theme}
      position="top-center"
      toastOptions={{
        style: {
          background: "var(--raised)",
          color: "var(--foreground)",
          border: "1px solid var(--border)",
          borderRadius: "var(--radius-control, 10px)",
          fontFamily: "inherit",
          fontSize: "0.9375rem",
        },
      }}
    />
  );
}
