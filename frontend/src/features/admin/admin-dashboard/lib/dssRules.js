import { SLA_TARGETS_HOURS } from "./dashboardAnalytics";
import { formatDuration } from "@/lib/utils";

/**
 * Municipal Decision Support System (DSS) Rules Engine
 *
 * Deterministic, explainable recommendation algorithms for municipal administrators.
 * Every recommendation answers:
 * 1. What requires attention right now? (title, severity)
 * 2. Why does it require attention? (reason)
 * 3. What action should the responsible person consider? (suggestedAction, actionLink)
 * 4. What evidence supports the recommendation? (evidence, metrics)
 * 5. What data limitations exist? (limitation)
 */

/**
 * Evaluates SLA breaches and near-breach risks across active reports.
 * @param {Array} reports - Evaluated reports list
 * @param {object} slaSummary - SLA analytics from analyzeSlaPerformance
 * @returns {Array<object>}
 */
const PRIORITY_ORDER = { URGENT: 0, HIGH: 1, NORMAL: 2, LOW: 3 };
const OPEN_STATUSES = new Set(["ASSIGNED", "IN_PROGRESS"]);

/** Rank actionable cases without guessing staff availability or crew capacity. */
export function generateSlaBreachRecommendations(reports = [], slaSummary = {}) {
  const departmentLoad = new Map();
  const staffLoad = new Map();
  reports.filter((r) => OPEN_STATUSES.has(r.status)).forEach((r) => {
    if (r.departmentId != null) departmentLoad.set(String(r.departmentId), (departmentLoad.get(String(r.departmentId)) || 0) + 1);
    if (r.assignedStaffId != null) staffLoad.set(String(r.assignedStaffId), (staffLoad.get(String(r.assignedStaffId)) || 0) + 1);
  });
  const ranked = [...(slaSummary.breachedReports || [])]
    .filter((r) => r.id != null && ["BREACHED", "AT_RISK"].includes(r.sla?.status))
    .sort((a, b) => {
      const breach = Number(b.sla.status === "BREACHED") - Number(a.sla.status === "BREACHED");
      return breach
        || (PRIORITY_ORDER[a.priority] ?? 2) - (PRIORITY_ORDER[b.priority] ?? 2)
        || (b.sla.overdueHours || 0) - (a.sla.overdueHours || 0)
        || (b.sla.elapsedHours || 0) - (a.sla.elapsedHours || 0)
        || String(a.reportCode || a.id).localeCompare(String(b.reportCode || b.id));
    });

  return ranked.map((report, index) => {
    const overdue = report.sla.status === "BREACHED";
    const pending = report.status === "PENDING_APPROVAL";
    const department = report.departmentName || report.plannedDepartmentName || "Department not assigned";
    const departmentId = report.departmentId ?? report.plannedDepartmentId;
    const assigned = report.assignedStaffId != null && Boolean(report.assignedStaffName);
    const owner = pending ? "Administrator — approve and route"
      : assigned ? report.assignedStaffName : "Administrator — assign responsible staff";
    const departmentOpenCount = departmentId == null ? null : departmentLoad.get(String(departmentId)) || 0;
    const staffOpenCount = assigned ? staffLoad.get(String(report.assignedStaffId)) || 0 : null;
    const targetHours = report.sla.targetHours ?? SLA_TARGETS_HOURS[report.priority] ?? SLA_TARGETS_HOURS.NORMAL;
    const remainingHours = Math.max(0, targetHours - (report.sla.elapsedHours || 0));
    const timing = overdue ? `${formatDuration(report.sla.overdueHours || 0)} overdue` : `${formatDuration(remainingHours)} to deadline`;
    return {
      id: `rec-report-${report.id}`,
      rank: index + 1,
      reportId: report.id,
      reportCode: report.reportCode || `Report ${report.id}`,
      title: report.title || report.reportCode || `Report ${report.id}`,
      severity: overdue ? "CRITICAL" : "WARNING",
      category: overdue ? "SLA_BREACH" : "SLA_RISK",
      priority: report.priority || "NORMAL",
      timing,
      targetHours,
      departmentOpenCount,
      staffOpenCount,
      owner,
      department,
      reason: `${report.priority || "NORMAL"} priority · ${timing} against a ${targetHours}h target.${pending ? " Approval is blocking department dispatch." : !assigned ? " No staff member is assigned." : " Assigned staff should confirm progress and the next update."}`,
      evidence: [
        timing,
        `${targetHours}h SLA from submission`,
        departmentOpenCount != null ? `${departmentOpenCount} active reports in department` : "Department routing required",
        staffOpenCount != null ? `${staffOpenCount} active reports assigned to this staff member` : "Staff assignment required",
      ],
      suggestedAction: pending ? "Review evidence, approve if valid, and confirm the department."
        : !assigned ? `Assign an available staff member in ${department}.`
        : `Ask ${report.assignedStaffName} for a progress update and completion plan; reassign only after checking availability.`,
      actionLabel: pending ? "Review & route report" : assigned ? "Open report & follow up" : "Open report & assign",
      actionLink: `/admin/reports/${report.id}`,
      isSimulated: false,
    };
  });
}

/**
 * Evaluates department load imbalance and potential operational bottlenecks.
 * @param {Array} departments - Analyzed departments list
 * @returns {Array<object>}
 */
export function generateWorkloadRecommendations(departments = []) {
  const recommendations = [];
  if (!departments || departments.length === 0) return recommendations;

  const totalOpen = departments.reduce((acc, d) => acc + (d.openCount || 0), 0);
  if (totalOpen === 0) return recommendations;

  // Identify departments carrying disproportionate share of open tickets (>= 35% and at least 3 tickets)
  const overloadedDepts = departments.filter((d) => (d.shareOfOpenLoad >= 35 && d.openCount >= 3));

  overloadedDepts.forEach((dept) => {
    const isCritical = dept.shareOfOpenLoad >= 50;

    recommendations.push({
      id: `rec-workload-${dept.id}`,
      title: `${dept.name} Holds ${dept.shareOfOpenLoad}% of All City-Wide Active Tickets`,
      severity: isCritical ? "CRITICAL" : "WARNING",
      category: "WORKLOAD_BALANCE",
      owner: "Administrator — coordinate with department",
      department: dept.name,
      reason: `Municipal report volume is heavily concentrated in ${dept.name}, which may indicate seasonal infrastructure stress or intake bottlenecks.`,
      evidence: [
        `${dept.openCount} active unresolved tickets out of ${totalOpen} city-wide (${dept.shareOfOpenLoad}% of total active load)`,
        `${dept.resolvedCount} completed tickets to date (Resolution Rate: ${dept.resolutionRate}%)`,
        dept.averageResolutionHours != null
          ? `Department Average Resolution Time: ${dept.averageResolutionHours}h`
          : "Historical resolution time benchmark not yet available",
      ],
      suggestedAction: `Review active assignments in ${dept.name} and assess whether inter-departmental workload redistribution or external support is required.`,
      actionLabel: `Inspect ${dept.name} Queue`,
      actionLink: `/admin/reports?departmentId=${dept.id}`,
      limitation: "Staffing roster and crew capacity data are not currently configured. This recommendation reflects ticket volume concentration rather than verified crew understaffing.",
      isSimulated: false,
    });
  });

  return recommendations;
}

/**
 * Evaluates intake bottlenecks in administrative verification and citizen registration queues.
 * @param {object} summary - GET /api/dashboard/admin summary data
 * @returns {Array<object>}
 */
export function generateTriageQueueRecommendations(summary = {}) {
  return [
    { count: summary?.pendingReportCount || 0, type: "reports", link: "/admin/report-approvals", action: "Review report approvals" },
    { count: summary?.pendingAccountCount || 0, type: "accounts", link: "/admin/approvals", action: "Review account approvals" },
  ].filter((queue) => queue.count > 0).map((queue) => ({
    id: `rec-approval-${queue.type}`,
    title: `${queue.count} ${queue.type} awaiting approval`,
    severity: "WARNING",
    category: "TRIAGE_BACKLOG",
    owner: "Administrator",
    reason: queue.type === "reports" ? "Pending reports cannot enter department dispatch until reviewed." : "Pending citizens cannot submit reports until their accounts are approved.",
    evidence: [`${queue.count} pending ${queue.type}`],
    suggestedAction: queue.type === "reports" ? "Verify the evidence and routing before approval." : "Review registration details and approve or reject the account.",
    actionLabel: queue.action,
    actionLink: queue.link,
    isSimulated: false,
  }));
}

/**
 * Aggregates all deterministic recommendation rules for the Admin Executive Dashboard.
 * @param {object} params
 * @param {object} params.summary - Raw summary response
 * @param {Array} params.departmentStats - Raw department performance
 * @param {Array} params.reports - Raw reports array
 * @param {object} params.analytics - Computed analytics engine output
 * @returns {Array<object>} Ranked report actions first, followed by workload and approval guidance.
 */
export function generateAdminRecommendations({ summary, departmentStats, reports, analytics }) {
  const recs = [
    ...generateSlaBreachRecommendations(reports, analytics?.sla),
    ...generateWorkloadRecommendations(analytics?.departments),
    ...generateTriageQueueRecommendations(summary),
  ];

  const severityOrder = { CRITICAL: 0, WARNING: 1, ADVISORY: 2 };

  return recs.sort((a, b) => {
    const orderA = severityOrder[a.severity] ?? 99;
    const orderB = severityOrder[b.severity] ?? 99;
    // Preserve the report ranking ahead of secondary workload/queue advice.
    if (a.reportId != null && b.reportId == null) return -1;
    if (b.reportId != null && a.reportId == null) return 1;
    if (a.reportId != null && b.reportId != null) return a.rank - b.rank;
    return orderA - orderB;
  });
}
