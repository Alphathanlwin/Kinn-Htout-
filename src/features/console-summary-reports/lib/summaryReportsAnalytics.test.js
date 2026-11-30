import { describe, expect, it } from "vitest";
import {
  computeMonthlySummaryReport,
  extractTownship,
  HOTSPOT_TIERS,
} from "./summaryReportsAnalytics";

describe("summaryReportsAnalytics", () => {
  it("extracts Yangon townships accurately from diverse addressText formats", () => {
    expect(extractTownship("Dhamikawaddy Street, Than Ta Dar Ward, Sanchaung, Yangon City, Yangon")).toBe("Sanchaung");
    expect(extractTownship("Thin Gan Gyun, Tarmwe")).toBe("Tarmwe");
    expect(extractTownship("North Okkalapa Ward 3")).toBe("North Okkalapa");
    expect(extractTownship("Hlaing Township")).toBe("Hlaing");
    expect(extractTownship("Thanlyin Bridge Approach")).toBe("Thanlyin");
  });

  it("computes October hotspot, top issue type, daily average, Sep delta, severity tiers, and suggested actions", () => {
    const reports = [
      // Hlaing: 4 issues (max -> Red Hotspot)
      { id: 1, categoryName: "Illegal Dumping", status: "ASSIGNED", priority: "HIGH", addressText: "Basic Education School Road, Hlaing", latitude: 16.855, longitude: 96.128, createdAt: "2026-10-05T10:00:00Z" },
      { id: 2, categoryName: "Illegal Dumping", status: "CLOSED", priority: "NORMAL", addressText: "Hlaing Township", latitude: 16.856, longitude: 96.130, createdAt: "2026-10-05T12:00:00Z" },
      { id: 3, categoryName: "Pothole / Damaged Road Surface", status: "IN_PROGRESS", priority: "URGENT", addressText: "Min Dhama Road, Hlaing, Yangon", latitude: 16.857, longitude: 96.129, createdAt: "2026-10-10T09:00:00Z" },
      { id: 4, categoryName: "Illegal Dumping", status: "PENDING_APPROVAL", priority: "NORMAL", addressText: "Thamaing College Road, Hlaing", latitude: 16.856, longitude: 96.131, createdAt: "2026-10-14T08:00:00Z" },
      // Sanchaung: 2 issues (50% of max -> Orange High)
      { id: 5, categoryName: "Illegal Dumping", status: "CLOSED", priority: "NORMAL", addressText: "Dhamikawaddy Street, Sanchaung, Yangon", latitude: 16.811, longitude: 96.126, createdAt: "2026-10-15T10:00:00Z" },
      { id: 6, categoryName: "Street Flooding", status: "RESOLVED", priority: "HIGH", addressText: "Baho Road, Sanchaung", latitude: 16.810, longitude: 96.118, createdAt: "2026-10-18T11:00:00Z" },
      // Bahan: 1 issue (25% of max -> Yellow Moderate)
      { id: 7, categoryName: "Pothole / Damaged Road Surface", status: "RESOLVED", priority: "NORMAL", addressText: "Inya Road, Bahan", latitude: 16.830, longitude: 96.155, createdAt: "2026-10-20T14:00:00Z" },
      // Nov report should be excluded from Oct summary
      { id: 8, categoryName: "Uncollected Garbage", status: "ASSIGNED", priority: "NORMAL", addressText: "Latha Market, Latha", latitude: 16.777, longitude: 96.158, createdAt: "2026-11-02T10:00:00Z" },
    ];

    const summary = computeMonthlySummaryReport(reports, { targetMonth: "2026-10" });

    expect(summary.totalCount).toBe(7);
    expect(summary.totalDays).toBe(31);
    expect(summary.averagePerDay).toBe(0.23);
    expect(summary.hotspot.township).toBe("Hlaing");
    expect(summary.hotspot.tier.key).toBe(HOTSPOT_TIERS.HOTSPOT.key);
    expect(summary.townships[1].township).toBe("Sanchaung");
    expect(summary.townships[1].tier.key).toBe(HOTSPOT_TIERS.HIGH.key);
    expect(summary.townships[2].township).toBe("Bahan");
    expect(summary.townships[2].tier.key).toBe(HOTSPOT_TIERS.MODERATE.key);
    expect(summary.topIssueType.name).toBe("Illegal Dumping");
    expect(summary.topIssueType.count).toBe(4);
    expect(summary.previousMonth.count).toBe(27);
    expect(summary.diffCount).toBe(-20);
    expect(summary.suggestedActions.length).toBeGreaterThanOrEqual(3);
  });

  it("uses department-scoped September baseline when viewing as Staff", () => {
    const reports = [
      { id: 1, categoryName: "Illegal Dumping", status: "CLOSED", priority: "NORMAL", addressText: "Latha Market, Latha", createdAt: "2026-10-03T10:00:00Z" },
      { id: 2, categoryName: "Uncollected Garbage", status: "ASSIGNED", priority: "NORMAL", addressText: "Pabedan, Yangon", createdAt: "2026-10-12T10:00:00Z" },
    ];

    const summary = computeMonthlySummaryReport(reports, {
      targetMonth: "2026-10",
      isDepartmentScoped: true,
      departmentId: 5,
      departmentName: "Urban Environmental Conservation & Cleansing Department",
    });

    expect(summary.previousMonth.count).toBe(5);
    expect(summary.diffCount).toBe(-3);
  });
});
