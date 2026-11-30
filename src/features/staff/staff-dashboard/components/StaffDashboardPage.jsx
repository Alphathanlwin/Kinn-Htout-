import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { useDepartmentName } from "@/hooks/useDepartmentName";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { useStaffDashboard } from "../hooks/useStaffDashboard";
import StaffKpiGrid from "./StaffKpiGrid";
import DecisionSupportPanel from "@/features/admin/admin-dashboard/components/AdminDecisionSupportPanel";
import StaffTrendsCard from "./StaffTrendsCard";
import StaffWorkloadPanel from "./StaffWorkloadPanel";
import StaffEscalationPanel from "./StaffEscalationPanel";
import RecentReportsTable from "./RecentReportsTable";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Layers,
  Activity,
  BarChart3,
  Clock,
  FileText,
  Sparkles,
  X,
} from "lucide-react";

/**
 * Operational Decision-Support System Dashboard (/staff).
 * Groups municipal department operations into 4 structured, cohesive tiers:
 * 1. Operational Velocity & Telemetry KPIs (StaffKpiGrid)
 * 2. Immediate Incident Escalation & SLA Queue (StaffEscalationPanel)
 * 3. Department Workload Balance & Intake Trends (StaffTrendsCard + StaffWorkloadPanel)
 * 4. Department Report Activity Feed (RecentReportsTable)
 * Includes a responsive view selection dropdown for focused workflows.
 */
export default function StaffDashboardPage() {
  const { t } = useLanguage();
  const { user } = useAuth();
  const departmentName = useDepartmentName(user?.departmentId);
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState("ALL"); // 'ALL' | 'KPIS' | 'ESCALATIONS' | 'TRENDS' | 'REPORTS'
  const [isDssOpen, setIsDssOpen] = useState(false);
  const { summary, analytics, recommendations, dismissRecommendation, isLoading, isRefreshing, refreshedAt, refetch, error } = useStaffDashboard();

  useEffect(() => {
    if (searchParams.get("dss") === "open") {
      setIsDssOpen(true);
    }
    const handleOpen = () => setIsDssOpen(true);
    window.addEventListener("kinnhtout:open-dss", handleOpen);
    return () => window.removeEventListener("kinnhtout:open-dss", handleOpen);
  }, [searchParams]);

  useEffect(() => {
    if (isDssOpen) refetch();
  }, [isDssOpen, refetch]);

  const closeDss = () => {
    setIsDssOpen(false);
    if (searchParams.get("dss") === "open") {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("dss");
      setSearchParams(nextParams, { replace: true });
    }
  };

  const escalationCount =
    (analytics?.sla?.breachedCount ?? 0) + (analytics?.sla?.atRiskCount ?? 0);
  const activeWorkloadCount = analytics?.workload?.totalActive ?? 0;
  const recentReportsCount = summary?.recentReports?.length ?? 0;

  return (
    <div className="flex flex-col gap-8">
      {/* Executive Operational Header with View Switcher */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            {departmentName ? `${t(departmentName)} — ${t("Operations Cockpit")}` : t("Staff Operations Cockpit")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted leading-relaxed">
            {t("Real-time decision support, municipal SLA compliance, and field crew workload dispatch.")}
          </p>
        </div>

        {/* Section View Dropdown Menu */}
        <div className="flex flex-col gap-1.5 shrink-0">
          <label className="text-xs font-medium text-ink-muted">
            {t("Dashboard View Selection")}
          </label>
          <Select value={activeSection} onValueChange={setActiveSection}>
            <SelectTrigger className="w-[230px] h-9 rounded-xl border-console-border/80 bg-surface px-3 text-xs font-semibold text-ink shadow-xs hover:border-brand/40 focus:ring-1 focus:ring-brand">
              <SelectValue placeholder={t("Select View")} />
            </SelectTrigger>
            <SelectContent align="end" className="w-[240px] rounded-xl border-console-border bg-surface p-1 shadow-lg text-xs">
              <SelectItem value="ALL" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center gap-2">
                  <Layers className="size-3.5 text-brand shrink-0" />
                  <span>{t("All Overview")}</span>
                </div>
              </SelectItem>

              <SelectItem value="KPIS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center gap-2">
                  <Activity className="size-3.5 text-brand shrink-0" />
                  <span>{t("Operational KPIs")}</span>
                </div>
              </SelectItem>

              <SelectItem value="ESCALATIONS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-rose-500 shrink-0" />
                    <span>{t("SLA Escalations")}</span>
                  </div>
                  {escalationCount > 0 && (
                    <span className="rounded-full bg-rose-500/15 px-1.5 py-0.2 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                      {escalationCount}
                    </span>
                  )}
                </div>
              </SelectItem>

              <SelectItem value="TRENDS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="size-3.5 text-brand shrink-0" />
                    <span>{t("Workload & Trends")}</span>
                  </div>
                  {activeWorkloadCount > 0 && (
                    <span className="rounded-full bg-brand/10 px-1.5 py-0.2 text-[10px] font-bold text-brand">
                      {activeWorkloadCount}
                    </span>
                  )}
                </div>
              </SelectItem>

              <SelectItem value="REPORTS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <FileText className="size-3.5 text-brand shrink-0" />
                    <span>{t("Recent Activity")}</span>
                  </div>
                  {recentReportsCount > 0 && (
                    <span className="rounded-full bg-surface-muted px-1.5 py-0.2 text-[10px] font-bold text-ink-muted">
                      {recentReportsCount}
                    </span>
                  )}
                </div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-console-border/70 bg-surface p-6 text-sm text-destructive">
          {error}
        </div>
      ) : (
        <>
          {/* GROUP 1: Operational Velocity & Telemetry KPIs */}
          {(activeSection === "ALL" || activeSection === "KPIS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {t("1. Operational Velocity & Telemetry KPIs")}
                  </span>
                  <span className="h-px flex-1 bg-console-border/70 mr-3" />
                </div>
                <button
                  type="button"
                  onClick={() => setIsDssOpen(true)}
                  className="flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand/20 transition-all active:scale-95 shrink-0"
                >
                  <Sparkles className="size-3.5" />
                  <span>{t("DSS & Operational Alert")}</span>
                </button>
              </div>

              {/* Actionable Decision-Support KPI Grid */}
              <StaffKpiGrid analytics={analytics} isLoading={isLoading} />
            </section>
          )}

          {/* GROUP 2: Immediate Incident Escalation & SLA Queue */}
          {(activeSection === "ALL" || activeSection === "ESCALATIONS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {t("2. Immediate Incident Escalation & SLA Queue")}
                  </span>
                  <span className="h-px flex-1 bg-console-border/70 mr-4" />
                </div>
                {escalationCount > 0 && (
                  <span className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {escalationCount} {t("tickets breached or at-risk")}
                  </span>
                )}
              </div>

              {/* Immediate Action & Escalation Queue */}
              <StaffEscalationPanel reports={analytics?.escalationQueue} />
            </section>
          )}

          {/* GROUP 3: Department Workload Balance & Intake Trends */}
          {(activeSection === "ALL" || activeSection === "TRENDS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {t("3. Department Workload & Activity Trends")}
                </span>
                <span className="h-px flex-1 bg-console-border/70" />
              </div>

              {/* Operational Analytics: Trends & Workload Balance */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <StaffTrendsCard
                  monthlySeries={analytics?.monthlySeries}
                  departmentId={user?.departmentId}
                  departmentName={departmentName}
                />
                <StaffWorkloadPanel
                  categoryBreakdown={analytics?.categoryBreakdown}
                  totalActive={analytics?.workload?.totalActive}
                />
              </div>
            </section>
          )}

          {/* GROUP 4: Department Report Activity Feed */}
          {(activeSection === "ALL" || activeSection === "REPORTS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {t("4. Department Report Activity Feed")}
                  </span>
                  <span className="h-px flex-1 bg-console-border/70 mr-4" />
                </div>
                <Link
                  to="/staff/reports"
                  className="text-xs font-medium text-brand hover:underline"
                >
                  {t("View full report archive")}
                </Link>
              </div>

              {/* Recent Department Reports Table */}
              <RecentReportsTable reports={summary?.recentReports} />
            </section>
          )}
        </>
      )}

      {/* Slide-over Quick Stats & Operational Alerts Drawer */}
      {isDssOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[600] flex justify-end bg-black/40 backdrop-blur-xs animate-in fade-in duration-200"
          onClick={closeDss}
        >
          <div
            className="relative flex h-full w-full max-w-2xl flex-col bg-surface shadow-2xl animate-in slide-in-from-right duration-200 border-l border-console-border overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-console-border px-5 py-4 bg-surface-muted/30">
              <div className="flex items-center gap-2.5">
                <div className="flex size-8 items-center justify-center rounded-xl bg-brand/15 text-brand shadow-inner">
                  <Sparkles className="size-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-bold tracking-tight text-ink">
                    {t("DSS & Operational Alert")}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t("Department telemetry, SLA compliance, and escalation alerts")}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeDss}
                aria-label={t("Close Drawer")}
                className="rounded-lg p-1.5 text-ink-muted hover:bg-surface-muted hover:text-ink transition-colors active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <DecisionSupportPanel recommendations={recommendations} onDismiss={dismissRecommendation} isLoading={isLoading} error={error} refreshedAt={refreshedAt} onRefresh={refetch} isRefreshing={isRefreshing} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
