import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router-dom";

import { TickProvider } from "./context/TickProvider";
import { UiStateProvider } from "./context/UiStateContext";
import { ToastProvider } from "./components/common/Toast";
import { router } from "./router";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <TickProvider>
        <UiStateProvider>
          <ToastProvider>
            <RouterProvider router={router} />
          </ToastProvider>
        </UiStateProvider>
      </TickProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
