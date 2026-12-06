import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { reportMapApi } from "../api/reportMapApi";
import { useReportMap, clearReportMapCache } from "./useReportMap";

vi.mock("../api/reportMapApi", () => ({
  reportMapApi: {
    listCategories: vi.fn(),
    getPublicPins: vi.fn(),
    getPins: vi.fn(),
  },
}));

const SAMPLE_PINS = [
  { id: 1, status: "PENDING_APPROVAL", categoryId: 10, categoryName: "Roads", priority: "NORMAL" },
  { id: 2, status: "ASSIGNED", categoryId: 10, categoryName: "Roads", priority: "HIGH" },
  { id: 3, status: "IN_PROGRESS", categoryId: 11, categoryName: "Water", priority: "URGENT" },
  { id: 4, status: "RESOLVED", categoryId: 10, categoryName: "Roads", priority: "NORMAL" },
  { id: 5, status: "CLOSED", categoryId: 11, categoryName: "Water", priority: "LOW" },
  { id: 6, status: "REJECTED", categoryId: 11, categoryName: "Water", priority: "LOW" },
];

describe("useReportMap", () => {
  beforeEach(() => {
    clearReportMapCache();
    reportMapApi.listCategories.mockResolvedValue([
      { id: 10, name: "Roads", icon: "road", colorHex: "#ff0000" },
      { id: 11, name: "Water", icon: "droplet", colorHex: "#0000ff" },
    ]);
    reportMapApi.getPins.mockResolvedValue(SAMPLE_PINS);
    reportMapApi.getPublicPins.mockResolvedValue(SAMPLE_PINS.filter((p) => p.status !== "PENDING_APPROVAL" && p.status !== "REJECTED"));
  });

  it("hides RESOLVED, CLOSED, and REJECTED pins by default (ACTIVE status)", async () => {
    const { result } = renderHook(() => useReportMap());

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.status).toBe("ACTIVE");
    expect(result.current.pins.map((p) => p.id)).toEqual([1, 2, 3]);
    expect(result.current.allPins.map((p) => p.id)).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it("reveals RESOLVED, CLOSED, or ALL pins when selected", async () => {
    const { result } = renderHook(() => useReportMap({ publicPins: true }));

    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.pins.map((p) => p.id)).toEqual([2, 3]);

    act(() => result.current.setStatus("RESOLVED"));
    expect(result.current.pins.map((p) => p.id)).toEqual([4]);

    act(() => result.current.setStatus("CLOSED"));
    expect(result.current.pins.map((p) => p.id)).toEqual([5]);

    act(() => result.current.setStatus("ALL"));
    expect(result.current.pins.map((p) => p.id)).toEqual([2, 3, 4, 5]);
  });
});
