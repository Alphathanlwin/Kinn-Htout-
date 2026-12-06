import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "@/services/apiClient";
import { getAllDashboardReports } from "./adminDashboardApi";
vi.mock("@/services/apiClient", () => ({ api: { get: vi.fn() } }));
beforeEach(() => vi.resetAllMocks());
describe("Complete DSS report snapshot", () => {
  it("loads beyond the first 100 reports", async () => {
    const first = Array.from({ length: 100 }, (_, id) => ({ id: id + 1 }));
    api.get.mockResolvedValueOnce({ data: { content: first, totalElements: 101, totalPages: 2 } })
      .mockResolvedValueOnce({ data: { content: [{ id: 101 }], totalElements: 101, totalPages: 2 } });
    expect(await getAllDashboardReports()).toHaveLength(101);
    expect(api.get).toHaveBeenLastCalledWith("/reports", { params: { page: 1, size: 100 } });
  });
  it("propagates a failed page rather than calculating recommendations from a partial list", async () => {
    api.get.mockResolvedValueOnce({ data: { content: [{ id: 1 }], totalElements: 2, totalPages: 2 } }).mockRejectedValueOnce(new Error("offline"));
    await expect(getAllDashboardReports()).rejects.toThrow("offline");
  });
  it("rejects duplicate/missing records and changing pagination snapshots", async () => {
    api.get.mockResolvedValueOnce({ data: { content: [{ id: 1 }], totalElements: 2, totalPages: 2 } }).mockResolvedValueOnce({ data: { content: [{ id: 1 }], totalElements: 2, totalPages: 2 } });
    await expect(getAllDashboardReports()).rejects.toThrow("incomplete");
  });
  it("accepts a verified empty database", async () => {
    api.get.mockResolvedValueOnce({ data: { content: [], totalElements: 0, totalPages: 0 } });
    expect(await getAllDashboardReports()).toEqual([]);
  });
});
