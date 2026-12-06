import { it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "@/app/providers/LanguageProvider";
import ConsoleNotificationsPage from "./ConsoleNotificationsPage";
vi.mock("@/app/providers/AuthProvider", () => ({ useAuth: () => ({ role: "STAFF" }) }));
vi.mock("@/hooks/useNotifications", () => ({ useNotifications: () => ({ notifications: [
 { id: 1, reportId: 97, title: "New report assigned to your department", message: "Report was routed to your department.", read: false, aiTriageDecision: "AUTO_ROUTED", aiTriaged: true, aiConfidenceScore: 93 },
 { id: 2, reportId: 12, title: "Report waiting too long", message: "Waiting for manual processing.", read: true, aiTriageDecision: null },
], isLoading: false, unreadCount: 1, markRead: vi.fn(), markAllRead: vi.fn() }) }));
it("shows AI Review for the actual auto-routed report and Manual Review for a manual report", () => {
 render(<MemoryRouter><LanguageProvider><ConsoleNotificationsPage /></LanguageProvider></MemoryRouter>);
 const auto = screen.getByText("New report assigned to your department").closest("li");
 const manual = screen.getByText("Report waiting too long").closest("li");
 expect(within(auto).getByText("AI Review")).toBeInTheDocument();
 expect(within(manual).getByText("Manual Review")).toBeInTheDocument();
 expect(within(manual).queryByText("AI Review")).not.toBeInTheDocument();
});
