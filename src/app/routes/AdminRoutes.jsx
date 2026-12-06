import { lazy } from "react";
import { Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoute";
import AdminLayout from "./AdminLayout";
import { ROLES } from "@/lib/rbac";
import { AdminDashboardPage } from "@/features/admin/admin-dashboard";
import { AdminCitizensPage } from "@/features/admin/admin-citizens";
import { AdminStaffPage } from "@/features/admin/admin-staff";
import { AdminApprovalsPage, AdminApprovalDetailPage } from "@/features/admin/admin-approvals";
import { AdminDepartmentsPage } from "@/features/admin/admin-departments";
import { AdminCategoriesPage } from "@/features/admin/admin-categories";
import { AdminReportApprovalsPage } from "@/features/admin/admin-report-approvals";
import { AdminProfilePage } from "@/features/admin/admin-profile";
import { AuditLogsPage } from "@/features/admin/admin-audit";
import { ConsoleReportsPage, ConsoleReportDetailPage } from "@/features/console-reports";
import { ConsoleNotificationsPage } from "@/features/console-notifications";
import { SettingsPage } from "@/features/settings";

// Lazy — pulls in the Leaflet map-vendor chunk only when the console map is opened.
const ConsoleMapPage = lazy(() =>
  import("@/features/console-map").then((m) => ({ default: m.ConsoleMapPage }))
);
const SummaryReportsPage = lazy(() =>
  import("@/features/console-summary-reports").then((m) => ({ default: m.SummaryReportsPage }))
);

/** Routes under /admin — Admin role only. */
export default function AdminRoutes() {
  return (
    <Route path="/admin" element={<ProtectedRoute allow={[ROLES.ADMIN]} />}>
      <Route element={<AdminLayout />}>
        <Route index element={<AdminDashboardPage />} />
        <Route path="reports" element={<ConsoleReportsPage />} />
        <Route path="reports/:id" element={<ConsoleReportDetailPage />} />
        <Route path="summary-reports" element={<SummaryReportsPage />} />
        <Route path="map" element={<ConsoleMapPage />} />
        <Route path="audit" element={<AuditLogsPage />} />
        <Route path="report-approvals" element={<AdminReportApprovalsPage />} />
        <Route path="citizens" element={<AdminCitizensPage />} />
        <Route path="staff" element={<AdminStaffPage />} />
        <Route path="approvals" element={<AdminApprovalsPage />} />
        <Route path="approvals/:id" element={<AdminApprovalDetailPage />} />
        <Route path="departments" element={<AdminDepartmentsPage />} />
        <Route path="categories" element={<AdminCategoriesPage />} />
        <Route path="notifications" element={<ConsoleNotificationsPage />} />
        <Route path="profile" element={<AdminProfilePage />} />
        <Route path="preferences" element={<SettingsPage />} />
      </Route>
    </Route>
  );
}
