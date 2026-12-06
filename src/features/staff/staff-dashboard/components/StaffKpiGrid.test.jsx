import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "@/app/providers/LanguageProvider";
import StaffKpiGrid from "./StaffKpiGrid";
import { computeStaffDashboardAnalytics } from "../lib/staffAnalytics";
it("shows four factual cards, overdue first, and omits the unsupported fix rate", () => {
  render(<MemoryRouter><LanguageProvider><StaffKpiGrid analytics={computeStaffDashboardAnalytics({})} /></LanguageProvider></MemoryRouter>);
  const cards = screen.getAllByRole("link");
  expect(cards).toHaveLength(4);
  expect(cards[0]).toHaveTextContent("Overdue reports");
  expect(cards[0]).toHaveAttribute("href", "/staff?dss=open");
  expect(screen.queryByText(/First-Time Fix/i)).not.toBeInTheDocument();
  expect(screen.getByText("No resolution data")).toBeInTheDocument();
  expect(screen.getByText("No citizen reviews")).toBeInTheDocument();
});
