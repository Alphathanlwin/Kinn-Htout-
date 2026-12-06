import { expect, it } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LanguageProvider } from "@/app/providers/LanguageProvider";
import ActionableKpiGrid from "./ActionableKpiGrid";
const analytics = { speed: { hasData: false }, sla: { breachedCount: 0, atRiskCount: 0 }, csat: { hasData: false } };
const show = (reports) => render(<MemoryRouter><LanguageProvider><ActionableKpiGrid analytics={analytics} reports={reports} /></LanguageProvider></MemoryRouter>);
it("shows older stored assessments by default and zero for a recent period without inventing reviews", () => {
  show(Array.from({ length: 4 }, (_, id) => ({ id, aiTriaged: true, createdAt: new Date(Date.now() - 23 * 86400000).toISOString() })));
  const period = screen.getByLabelText("AI review period");
  const card = period.closest("a");
  expect(period).toHaveValue("all_time");
  expect(within(card).getByText("4")).toBeInTheDocument();
  fireEvent.change(period, { target: { value: "this_week" } });
  expect(within(card).getByText("0")).toBeInTheDocument();
});
it("shows zero when no stored assessments exist", () => {
  show([{ id: 1, aiTriaged: false }]);
  const card = screen.getByLabelText("AI review period").closest("a");
  expect(within(card).getByText("0")).toBeInTheDocument();
});
