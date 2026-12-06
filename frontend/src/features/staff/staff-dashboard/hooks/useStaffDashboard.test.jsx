import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useStaffDashboard } from "./useStaffDashboard";
import { staffDashboardApi } from "../api/staffDashboardApi";
const state = vi.hoisted(() => ({ user: { userId: 1, departmentId: 2 } }));
vi.mock("@/app/providers/AuthProvider", () => ({ useAuth: () => ({ user: state.user }) }));
vi.mock("../api/staffDashboardApi", () => ({ staffDashboardApi: { getSummary: vi.fn(), getAllReports: vi.fn(), getDepartmentPerformance: vi.fn() } }));
beforeEach(() => {
  vi.resetAllMocks();
  staffDashboardApi.getSummary.mockResolvedValue({ recentReports: [], monthlySeries: [] });
  staffDashboardApi.getDepartmentPerformance.mockResolvedValue([{ departmentId: 2, averageResolutionHours: 12 }, { departmentId: 3, averageResolutionHours: 20 }]);
});
describe("Staff snapshot scope and source errors", () => {
  it("loads complete department reports and clears cached data when the department changes", async () => {
    state.user = { userId: 101, departmentId: 2 };
    staffDashboardApi.getAllReports.mockResolvedValue([{ id: 1, departmentId: 2, status: "ASSIGNED" }]);
    const { result, rerender } = renderHook(() => useStaffDashboard());
    await waitFor(() => expect(result.current.reports).toHaveLength(1));
    expect(result.current.analytics.speed.averageHours).toBe(12);
    state.user = { userId: 102, departmentId: 3 };
    staffDashboardApi.getAllReports.mockResolvedValue([{ id: 2, departmentId: 3, status: "ASSIGNED" }]);
    rerender();
    expect(result.current.reports).toEqual([]);
    await waitFor(() => expect(result.current.reports[0]?.id).toBe(2));
    expect(result.current.analytics.speed.averageHours).toBe(20);
  });
  it("does not treat a failed report request as an empty healthy department", async () => {
    state.user = { userId: 103, departmentId: 2 };
    staffDashboardApi.getAllReports.mockRejectedValue(new Error("Reports unavailable"));
    const { result } = renderHook(() => useStaffDashboard());
    await waitFor(() => expect(result.current.error).toBe("Reports unavailable"));
    expect(result.current.refreshedAt).toBeUndefined();
  });
  it("rejects a report snapshot containing another department's records", async () => {
    state.user = { userId: 104, departmentId: 2 };
    staffDashboardApi.getAllReports.mockResolvedValue([{ id: 9, departmentId: 3 }]);
    const { result } = renderHook(() => useStaffDashboard());
    await waitFor(() => expect(result.current.error).toContain("does not match your department"));
    expect(result.current.reports).toEqual([]);
  });
});
