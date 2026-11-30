import { describe, expect, it } from "vitest";
import { generateSlaBreachRecommendations, generateTriageQueueRecommendations, generateAdminRecommendations } from "./dssRules";
import { analyzeSlaPerformance } from "./dashboardAnalytics";

const report = (id, priority, hours, extra = {}) => ({
  id, reportCode: `RPT-${id}`, title: `Issue ${id}`, priority, status: "ASSIGNED",
  departmentId: 1, departmentName: "Roads", createdAt: new Date(Date.now() - hours * 3600000).toISOString(), ...extra,
});
const recommendations = (reports) => generateSlaBreachRecommendations(reports, analyzeSlaPerformance(reports));

describe("Report-level decision support", () => {
  it("orders overdue cases first, then urgency, then hours overdue, with stable ranks", () => {
    const reports = [report(1, "LOW", 400), report(2, "URGENT", 40), report(3, "HIGH", 100), report(4, "URGENT", 60), report(5, "URGENT", 20)];
    const recs = recommendations(reports);
    expect(recs.map((r) => r.reportId)).toEqual([4, 2, 3, 1, 5]);
    expect(recs.map((r) => r.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(recs[4].category).toBe("SLA_RISK");
  });

  it("names the assigned staff, department, actual workloads, and exact report link", () => {
    const reports = [report(8, "HIGH", 70, { assignedStaffId: 9, assignedStaffName: "Aye Aye" }), report(9, "NORMAL", 2, { assignedStaffId: 9, assignedStaffName: "Aye Aye" })];
    const [rec] = recommendations(reports);
    expect(rec.owner).toBe("Aye Aye");
    expect(rec.department).toBe("Roads");
    expect(rec.actionLink).toBe("/admin/reports/8");
    expect(rec.evidence).toContain("2 active reports in department");
    expect(rec.evidence).toContain("2 active reports assigned to this staff member");
    expect(rec.reason).toContain("22h overdue");
  });

  it("asks the administrator to assign unassigned work instead of inventing capacity", () => {
    const [rec] = recommendations([report(1, "HIGH", 70)]);
    expect(rec.owner).toContain("Administrator");
    expect(rec.actionLabel).toBe("Open report & assign");
  });

  it("routes pending reports through admin review and uses the planned department", () => {
    const [rec] = recommendations([report(1, "HIGH", 70, { status: "PENDING_APPROVAL", departmentId: null, departmentName: null, plannedDepartmentId: 2, plannedDepartmentName: "Water" })]);
    expect(rec.owner).toBe("Administrator — approve and route");
    expect(rec.department).toBe("Water");
    expect(rec.actionLink).toBe("/admin/reports/1");
    expect(rec.reason).toContain("Approval is blocking");
  });

  it("includes at-risk cases alongside overdue cases with the correct remaining window", () => {
    const recs = recommendations([report(1, "URGENT", 40), report(2, "LOW", 130)]);
    expect(recs).toHaveLength(2);
    expect(recs[1].evidence).toContain("1 day 14hr to deadline");
  });

  it("does not recommend resolved, rejected, closed or on-track cases", () => {
    expect(recommendations([report(1, "HIGH", 200, { status: "RESOLVED" }), report(2, "HIGH", 200, { status: "CLOSED" }), report(3, "HIGH", 200, { status: "REJECTED" }), report(4, "HIGH", 1)])).toEqual([]);
  });

  it("uses separate working links for report and account approvals", () => {
    const recs = generateTriageQueueRecommendations({ pendingReportCount: 5, pendingAccountCount: 2 });
    expect(recs.map((r) => r.actionLink)).toEqual(["/admin/report-approvals", "/admin/approvals"]);
    expect(generateTriageQueueRecommendations({})).toEqual([]);
  });

  it("keeps ranked reports ahead of generic workload and queue guidance", () => {
    const reports = [report(1, "URGENT", 20)];
    const result = generateAdminRecommendations({ reports, summary: { pendingAccountCount: 1 }, analytics: { sla: analyzeSlaPerformance(reports), departments: [{ id: 1, name: "Roads", openCount: 5, shareOfOpenLoad: 100 }] } });
    expect(result[0].reportId).toBe(1);
    expect(result.find((r) => r.category === "WORKLOAD_BALANCE").actionLink).toBe("/admin/reports?departmentId=1");
    expect(generateAdminRecommendations({})).toEqual([]);
  });
});
