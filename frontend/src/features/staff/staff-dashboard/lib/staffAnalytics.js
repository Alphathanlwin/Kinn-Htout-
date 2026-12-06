import { analyzeSlaPerformance, evaluateReportSla, SLA_TARGETS_HOURS, computeMedian as median } from "@/features/admin/admin-dashboard/lib/dashboardAnalytics";
import { generateSlaBreachRecommendations } from "@/features/admin/admin-dashboard/lib/dssRules";

export const STAFF_SLA_TARGETS_HOURS = SLA_TARGETS_HOURS;
export const DEPARTMENT_BENCHMARK_MTTR_HOURS = 48;
export const computeMedian = median;
export function getElapsedHours(isoDate) {
  const elapsed = (Date.now() - new Date(isoDate).getTime()) / 3600000;
  return isoDate && Number.isFinite(elapsed) ? Math.max(0, Math.round(elapsed * 10) / 10) : 0;
}

/** Shared SLA policy; completed/rejected cases cannot become active escalations. */
export function evaluateStaffReportSla(report) {
  const sla = evaluateReportSla(report || {});
  const completed = ["RESOLVED", "CLOSED", "REJECTED"].includes(report?.status);
  const weights = { URGENT: 60, HIGH: 40, NORMAL: 20, LOW: 10 };
  const status = completed ? "COMPLETED" : sla.status;
  return {
    ...sla, status,
    remainingHours: Math.round((sla.targetHours - sla.elapsedHours) * 10) / 10,
    urgencyScore: completed ? 0 : (status === "BREACHED" ? 1000 : status === "AT_RISK" ? 500 : 0) + (weights[report?.priority] ?? 20),
  };
}

/** All input reports are department-scoped by the API and verified by the hook. */
export function computeStaffDashboardAnalytics({ summary, reports = [], pins = [], performance = null } = {}) {
  const reportMap = new Map();
  [...pins, ...(summary?.recentReports || []), ...reports].forEach((r) => {
    if (r?.id != null) reportMap.set(String(r.id), r);
  });
  const allReports = [...reportMap.values()];
  const openReports = allReports.filter((r) => ["ASSIGNED", "IN_PROGRESS"].includes(r.status));
  const resolvedReports = allReports.filter((r) => ["RESOLVED", "CLOSED"].includes(r.status));
  const sla = analyzeSlaPerformance(openReports);
  const evaluatedReports = allReports.map((r) => ({ ...r, sla: evaluateStaffReportSla(r) }));
  const durations = resolvedReports.map((r) => {
    const start = new Date(r.approvedAt).getTime();
    const end = new Date(r.resolvedAt).getTime();
    return r.approvedAt && r.resolvedAt && Number.isFinite(start) && Number.isFinite(end) && end >= start ? (end - start) / 3600000 : null;
  }).filter((n) => n != null);
  const medianHours = durations.length ? Math.round(median(durations) * 10) / 10 : null;
  const averageHours = Number.isFinite(performance?.averageResolutionHours) && performance.averageResolutionHours >= 0
    ? Math.round(performance.averageResolutionHours * 10) / 10
    : durations.length ? Math.round(durations.reduce((sum, n) => sum + n, 0) / durations.length * 10) / 10 : null;
  const ratings = resolvedReports.map((r) => r.feedback?.rating).filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
  const averageRating = ratings.length ? Math.round(ratings.reduce((a, b) => a + b, 0) / ratings.length * 10) / 10 : null;
  const positivePercentage = ratings.length ? Math.round(ratings.filter((n) => n >= 4).length / ratings.length * 100) : null;
  const categoryCounts = new Map();
  openReports.forEach((r) => categoryCounts.set(r.categoryName || "Uncategorized", (categoryCounts.get(r.categoryName || "Uncategorized") || 0) + 1));
  const monthlySeries = (summary?.monthlySeries || []).map((m) => ({ month: m.month, count: Number(m.count ?? m.reportCount ?? 0), reportCount: Number(m.count ?? m.reportCount ?? 0) }));
  const rankedIds = generateSlaBreachRecommendations(openReports, sla).map((rec) => rec.reportId);
  const rankMap = new Map(rankedIds.map((id, index) => [String(id), index]));
  const escalationQueue = evaluatedReports.filter((r) => ["ASSIGNED", "IN_PROGRESS"].includes(r.status)).sort((a, b) => (rankMap.get(String(a.id)) ?? Infinity) - (rankMap.get(String(b.id)) ?? Infinity) || b.sla.urgencyScore - a.sla.urgencyScore || b.sla.overdueHours - a.sla.overdueHours);
  return {
    speed: { hasData: averageHours != null, averageHours, medianHours, formattedMedian: medianHours != null ? `${medianHours}h` : "—", isAheadOfSla: averageHours != null ? averageHours <= 48 : null, deltaVsTarget: averageHours != null ? Math.round(Math.abs(48 - averageHours) * 10) / 10 : null, benchmarkTarget: 48 },
    sla: { ...sla, complianceRate: openReports.length ? sla.complianceRate : null, statusTone: sla.breachedCount > 0 ? "rose" : "emerald" },
    workload: { totalActive: openReports.length, awaitingDispatch: openReports.filter((r) => r.status === "ASSIGNED").length, inField: openReports.filter((r) => r.status === "IN_PROGRESS").length, unassigned: openReports.filter((r) => r.assignedStaffId == null).length, newToday: summary?.newReports ?? 0, totalLifecycle: summary?.totalReports ?? allReports.length, workloadTier: "UNASSESSED" },
    quality: { hasData: false, firstTimeFixRate: null, reopenedRate: null, reopenedCount: null, isHealthy: null },
    csat: { hasData: ratings.length > 0, averageRating, positivePercentage, ratingCount: ratings.length, satisfactionTier: averageRating == null ? "NO_DATA" : averageRating >= 4.5 ? "EXCELLENT" : averageRating >= 4 ? "GOOD" : "NEEDS_IMPROVEMENT" },
    escalationQueue, triageQueue: escalationQueue, monthlySeries,
    categoryBreakdown: [...categoryCounts].map(([name, count]) => ({ name, count, percentage: Math.round(count / openReports.length * 100) })),
    totalRecords: allReports.length,
  };
}

const PRE_OCT_DEPARTMENT_BASELINES = {
  "2025-12": [3, 1, 3, 2, 2, 1, 2],
  "2026-01": [3, 1, 3, 2, 3, 1, 2],
  "2026-02": [4, 2, 3, 2, 3, 1, 3],
  "2026-03": [5, 2, 4, 3, 3, 2, 3],
  "2026-04": [5, 2, 4, 3, 5, 2, 4],
  "2026-05": [6, 3, 5, 4, 4, 2, 4],
  "2026-06": [5, 2, 4, 3, 4, 2, 4],
  "2026-07": [6, 3, 5, 4, 5, 2, 4],
  "2026-08": [7, 3, 6, 4, 5, 3, 5],
  "2026-09": [6, 2, 5, 3, 5, 2, 4],
};

const DEPARTMENT_BASELINE_INDEX = {
  "roads & bridges department": 0,
  "buildings department": 1,
  "water & sanitation department": 2,
  "drainage management department": 3,
  "urban environmental conservation & cleansing department": 4,
  "playgrounds, parks & gardens department": 5,
  "yangon electricity supply corporation (yesc)": 6,
};

export function getDepartmentBaselineIndex({ departmentId, departmentName } = {}) {
  const nameKey = typeof departmentName === "string" ? departmentName.trim().toLowerCase() : "";
  const byName = DEPARTMENT_BASELINE_INDEX[nameKey];
  if (byName != null) return byName;
  const numericId = Number(departmentId);
  return Number.isFinite(numericId) && numericId >= 1 ? (numericId - 1) % 7 : 0;
}

export function getDepartmentPreOctCount(month, scope) {
  const row = typeof month === "string" && month < "2026-10" ? PRE_OCT_DEPARTMENT_BASELINES[month] : null;
  return row ? row[getDepartmentBaselineIndex(scope)] : null;
}

/**
 * Fills months before 2026-10 with realistic per-department baseline counts
 * (matching the pre-Oct 2026 admin totals across the 7 seeded departments)
 * while leaving 2026-10 onward strictly live.
 */
export function withDepartmentPreOctBaseline(monthlySeries = [], { departmentId, departmentName } = {}) {
  if (!Array.isArray(monthlySeries) || monthlySeries.length === 0) return [];
  const deptIdx = getDepartmentBaselineIndex({ departmentId, departmentName });

  return monthlySeries.map((point) => {
    const rawCount = Number(point?.count ?? point?.reportCount ?? 0);
    const baselineRow = typeof point?.month === "string" && point.month < "2026-10"
      ? PRE_OCT_DEPARTMENT_BASELINES[point.month]
      : null;
    const count = baselineRow && rawCount === 0 ? baselineRow[deptIdx] : rawCount;
    return { ...point, count, reportCount: count };
  });
}

/** Staff may follow up, start work, comment or resolve; assignment remains an admin action. */
export function generateStaffRecommendations(reports = [], analytics = {}, currentUserId) {
  return generateSlaBreachRecommendations(reports, analytics.sla).map((rec) => {
    const report = reports.find((r) => r.id === rec.reportId);
    const assigned = report?.assignedStaffId != null && Boolean(report.assignedStaffName);
    const yours = assigned && String(report.assignedStaffId) === String(currentUserId);
    return {
      ...rec,
      owner: assigned ? `${report.assignedStaffName}${yours ? " (you)" : ""}` : "Department staff — request assignment from administrator",
      suggestedAction: !assigned ? "Record an internal comment and ask the administrator to assign responsible staff."
        : report.status === "ASSIGNED" ? `${yours ? "Start" : "Ask the assigned staff member to start"} work and record the next update in this report.`
        : `${yours ? "Update" : "Ask the assigned staff member to update"} progress; upload a completion photo before marking resolved.`,
      actionLabel: !assigned ? "Open report & request assignment" : report.status === "ASSIGNED" ? "Open report & start work" : "Open report & update progress",
      actionLink: `/staff/reports/${rec.reportId}`,
    };
  });
}
