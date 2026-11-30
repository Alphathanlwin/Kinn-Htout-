import { describe, expect, it } from "vitest";
import { evaluateStaffReportSla, computeStaffDashboardAnalytics, generateStaffRecommendations, computeMedian, withDepartmentPreOctBaseline } from "./staffAnalytics";
const report = (id, priority, hours, extra = {}) => ({ id, reportCode: `RPT-${id}`, title: `Issue ${id}`, priority, status: "ASSIGNED", departmentId: 2, departmentName: "Water", createdAt: new Date(Date.now() - hours * 3600000).toISOString(), ...extra });

describe("Department data and decision support", () => {
  it("uses the shared SLA policy and excludes completed or rejected reports", () => {
    expect(evaluateStaffReportSla(report(1, "URGENT", 26)).status).toBe("BREACHED");
    expect(evaluateStaffReportSla(report(2, "HIGH", 40)).status).toBe("AT_RISK");
    expect(evaluateStaffReportSla(report(3, "HIGH", 200, { status: "REJECTED" })).status).toBe("COMPLETED");
  });
  it("does not fabricate counts, satisfaction, resolution time or monthly history", () => {
    const data = computeStaffDashboardAnalytics({});
    expect(data.workload.totalActive).toBe(0);
    expect(data.workload.newToday).toBe(0);
    expect(data.csat.positivePercentage).toBeNull();
    expect(data.csat.ratingCount).toBe(0);
    expect(data.speed.medianHours).toBeNull();
    expect(data.speed.hasData).toBe(false);
    expect(data.quality.hasData).toBe(false);
    expect(data.monthlySeries).toEqual([]);
  });
  it("preserves zero monthly counts and does not infer fix time from current report age", () => {
    const data = computeStaffDashboardAnalytics({ summary: { monthlySeries: [{ month: "2026-11", count: 0 }] }, reports: [report(1, "HIGH", 200, { status: "RESOLVED" })] });
    expect(data.monthlySeries[0].count).toBe(0);
    expect(data.speed.hasData).toBe(false);
  });
  it("uses the recorded department resolution average and actual submitted reviews", () => {
    const data = computeStaffDashboardAnalytics({ performance: { averageResolutionHours: 12.35 }, reports: [report(1, "HIGH", 80, { status: "RESOLVED", feedback: { rating: 5 } }), report(2, "HIGH", 80, { status: "CLOSED", feedback: { rating: 2 } })] });
    expect(data.speed.averageHours).toBe(12.4);
    expect(data.csat.positivePercentage).toBe(50);
    expect(data.csat.ratingCount).toBe(2);
  });
  it("counts category workload from active cases only", () => {
    const data = computeStaffDashboardAnalytics({ reports: [report(1, "HIGH", 1, { categoryName: "Leaks" }), report(2, "HIGH", 5, { status: "RESOLVED", categoryName: "Drains" })] });
    expect(data.workload.totalActive).toBe(1);
    expect(data.categoryBreakdown).toEqual([{ name: "Leaks", count: 1, percentage: 100 }]);
  });
  it("ranks overdue priority cases and links only to staff report pages", () => {
    const reports = [report(1, "LOW", 400), report(2, "URGENT", 60, { assignedStaffId: 7, assignedStaffName: "Aye Aye" }), report(3, "HIGH", 70)];
    const data = computeStaffDashboardAnalytics({ reports });
    const recs = generateStaffRecommendations(reports, data, 7);
    expect(recs.map((r) => r.reportId)).toEqual([2, 3, 1]);
    expect(recs[0].owner).toBe("Aye Aye (you)");
    expect(recs[0].actionLink).toBe("/staff/reports/2");
    expect(recs[0].actionLabel).toBe("Open report & start work");
    expect(recs[1].suggestedAction).toContain("administrator");
    expect(recs.every((r) => r.actionLink.startsWith("/staff/reports/"))).toBe(true);
  });
  it("requires a completion photo for in-progress recommendations", () => {
    const reports = [report(1, "HIGH", 70, { status: "IN_PROGRESS", assignedStaffId: 7, assignedStaffName: "Aye Aye" })];
    const [rec] = generateStaffRecommendations(reports, computeStaffDashboardAnalytics({ reports }), 7);
    expect(rec.suggestedAction).toContain("completion photo");
    expect(rec.actionLabel).toBe("Open report & update progress");
  });
  it("keeps median calculations correct when genuine resolution timestamps are supplied", () => {
    expect(computeMedian([10, 20, 30, 40])).toBe(25);
    const data = computeStaffDashboardAnalytics({ reports: [report(1, "HIGH", 70, { status: "RESOLVED", approvedAt: "2026-11-01T00:00:00", resolvedAt: "2026-11-01T06:00:00" })] });
    expect(data.speed.medianHours).toBe(6);
  });
  it("fills pre-Oct months per department while preserving live Oct+ counts", () => {
    const months = ["2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11"];
    const baseSeries = months.map((month) => ({
      month,
      count: month === "2026-10" ? 3 : 0,
      reportCount: month === "2026-10" ? 3 : 0,
    }));

    const parks = withDepartmentPreOctBaseline(baseSeries, {
      departmentId: 6,
      departmentName: "Playgrounds, Parks & Gardens Department",
    });
    expect(parks.find((p) => p.month === "2026-01").count).toBe(1);
    expect(parks.find((p) => p.month === "2026-08").count).toBe(3);
    expect(parks.find((p) => p.month === "2026-10").count).toBe(3);
    expect(parks.find((p) => p.month === "2026-11").count).toBe(0);

    // Sum of all 7 departments for Jan–Sep 2026 matches the admin baseline
    const janSepSums = [15, 18, 22, 25, 28, 24, 29, 33, 27];
    const perDept = [1, 2, 3, 4, 5, 6, 7].map((id) =>
      withDepartmentPreOctBaseline(baseSeries, { departmentId: id })
    );
    janSepSums.forEach((expected, idx) => {
      const m = `2026-0${idx + 1}`;
      const sum = perDept.reduce((acc, s) => acc + s.find((p) => p.month === m).count, 0);
      expect(sum).toBe(expected);
    });
  });
});
