import { createHashRouter, Navigate } from "react-router-dom";

import { AppShell } from "./components/layout/AppShell";
import { DailyReportPage } from "./pages/DailyReportPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SettingsPage } from "./pages/SettingsPage";
import { TicketDetailPage } from "./pages/TicketDetailPage";
import { TicketsPage } from "./pages/TicketsPage";
import { WeeklyReportPage } from "./pages/WeeklyReportPage";

export const router = createHashRouter([
  {
    path: "/",
    element: <AppShell />,
    children: [
      { index: true, element: <Navigate to="/tickets" replace /> },
      { path: "tickets", element: <TicketsPage /> },
      { path: "tickets/:ticketId", element: <TicketDetailPage /> },
      { path: "daily", element: <DailyReportPage /> },
      { path: "weekly", element: <WeeklyReportPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
]);
