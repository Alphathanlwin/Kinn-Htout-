import { api } from "@/services/apiClient";
import { getAllReportRecords } from "@/features/console-reports/api/reportSnapshotApi";

/**
 * api-standards.md § Dashboard, Leaderboard and Notification Endpoints —
 * "GET /api/dashboard/admin". Response shape (see the documented example
 * body): `pendingAccountCount`, `pendingReportCount`, `totalCitizenCount`,
 * `totalReportCount`, `recentRegistrations` (PENDING citizens only, up to
 * 10), `reportsAwaitingApproval` (up to 10). The four stat cards in
 * AdminDashboardPage map straight onto the first four fields.
 *
 * Approve/reject for both "Recent registrations" and "Reports awaiting
 * approval" happen on their respective detail pages (admin-approvals /
 * report detail) instead of inline here.
 */
export { getAllReportRecords as getAllDashboardReports } from "@/features/console-reports/api/reportSnapshotApi";

export const adminDashboardApi = {
  getAllReports: getAllReportRecords,
  getSummary: () => api.get("/dashboard/admin").then((res) => res.data),
  getCategoryVolume: () => api.get("/dashboard/categories").then((res) => res.data),
  getDepartmentPerformance: () => api.get("/dashboard/departments").then((res) => res.data),
  getReports: (params = { size: 100 }) => api.get("/reports", { params }).then((res) => res.data),
};
