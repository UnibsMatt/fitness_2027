import { QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { RouterProvider } from "react-router/dom";
import { Toaster } from "@/components/ui/sonner";
import { createRouter } from "@/routes";
import { createQueryClient } from "./query-client";
import { appText } from "@/components/messages";

document.querySelector('meta[name="description"]')?.setAttribute("content", appText.description);

export function App() {
  const [client] = useState(createQueryClient);
  const [router] = useState(createRouter);
  return (
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
      <Toaster />
    </QueryClientProvider>
  );
}
