import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import ActivityOverviewCard from "./ActivityOverviewCard";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { useAdminDashboard } from "../hooks/useAdminDashboard";
import ActionableKpiGrid from "./ActionableKpiGrid";
import AdminDecisionSupportPanel from "./AdminDecisionSupportPanel";
import AtRiskReportsPanel from "./AtRiskReportsPanel";
import ReportsAwaitingApprovalPanel from "./ReportsAwaitingApprovalPanel";
import RecentRegistrationsPanel from "./RecentRegistrationsPanel";
import DepartmentWorkloadPanel from "./DepartmentWorkloadPanel";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkles, BarChart3, Clock, CheckSquare, Layers, X } from "lucide-react";

/**
 * Executive Municipal Decision-Support Dashboard (/admin).
 * Groups municipal data into clearly labeled, cohesive operational sections:
 * 1. Executive Decision Support & City-Wide Velocity (DSS + KPI Grid)
 * 2. Administrative Approvals & Verification (Reports Awaiting Approval + Citizen Signups)
 * 3. Immediate Escalation Queue (SLA-Breached & At-Risk Reports)
 * 4. Municipal Operations & Workload Balance (Department Workload + Activity Trends)
 */
export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState("ALL"); // 'ALL' | 'DECISIONS' | 'APPROVALS' | 'ESCALATIONS' | 'OPERATIONS'
  const [isDssOpen, setIsDssOpen] = useState(false);
  const { summary, categoryVolume, analytics, recommendations, reports, dismissRecommendation, isLoading, isRefreshing, refreshedAt, refresh, error } =
    useAdminDashboard();

  useEffect(() => {
    if (searchParams.get("dss") === "open") {
      setIsDssOpen(true);
    }
    const handleOpen = () => setIsDssOpen(true);
    window.addEventListener("kinnhtout:open-dss", handleOpen);
    return () => window.removeEventListener("kinnhtout:open-dss", handleOpen);
  }, [searchParams]);

  useEffect(() => {
    if (isDssOpen) refresh();
  }, [isDssOpen, refresh]);

  const closeDss = () => {
    setIsDssOpen(false);
    if (searchParams.get("dss") === "open") {
      const nextParams = new URLSearchParams(searchParams);
      nextParams.delete("dss");
      setSearchParams(nextParams, { replace: true });
    }
  };

  const pendingApprovalsCount =
    (summary?.pendingReportCount || 0) + (summary?.pendingAccountCount || 0);
  const slaIssuesCount =
    (analytics?.sla?.breachedCount || 0) + (analytics?.sla?.atRiskCount || 0);

  return (
    <div className="flex flex-col gap-8">
      {/* Executive Header with Perspective Navigation */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            {t("Admin Dashboard")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted leading-relaxed">
            {t("City-wide operational velocity, SLA compliance, and municipal workload dispatch.")}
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

              <SelectItem value="DECISIONS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <Sparkles className="size-3.5 text-brand shrink-0" />
                    <span>{t("Decision Support")}</span>
                  </div>
                  {recommendations.length > 0 && (
                    <span className="rounded-full bg-brand/10 px-1.5 py-0.2 text-[10px] font-bold text-brand">
                      {recommendations.length}
                    </span>
                  )}
                </div>
              </SelectItem>

              <SelectItem value="APPROVALS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="size-3.5 text-amber-500 shrink-0" />
                    <span>{t("Approvals Queue")}</span>
                  </div>
                  {pendingApprovalsCount > 0 && (
                    <span className="rounded-full bg-amber-500/15 px-1.5 py-0.2 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      {pendingApprovalsCount}
                    </span>
                  )}
                </div>
              </SelectItem>

              <SelectItem value="ESCALATIONS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center justify-between w-full pr-1">
                  <div className="flex items-center gap-2">
                    <Clock className="size-3.5 text-rose-500 shrink-0" />
                    <span>{t("SLA Escalations")}</span>
                  </div>
                  {slaIssuesCount > 0 && (
                    <span className="rounded-full bg-rose-500/15 px-1.5 py-0.2 text-[10px] font-bold text-rose-600 dark:text-rose-400">
                      {slaIssuesCount}
                    </span>
                  )}
                </div>
              </SelectItem>

              <SelectItem value="OPERATIONS" className="rounded-lg py-2 text-xs font-medium cursor-pointer">
                <div className="flex items-center gap-2">
                  <BarChart3 className="size-3.5 text-brand shrink-0" />
                  <span>{t("Operations & Trends")}</span>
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
          {/* GROUP 1: Executive Decision Support & City-Wide Velocity */}
          {(activeSection === "ALL" || activeSection === "DECISIONS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {t("1. Executive Decision Support & Velocity")}
                  </span>
                  <span className="h-px flex-1 bg-console-border/70 mr-3" />
                </div>
                {recommendations?.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setIsDssOpen(true)}
                    className="flex items-center gap-1.5 rounded-lg border border-brand/30 bg-brand/10 px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand/20 transition-all active:scale-95 shrink-0"
                  >
                    <Sparkles className="size-3.5" />
                    <span>{t("DSS Recommendations ({count})", { count: recommendations.length })}</span>
                  </button>
                )}
              </div>

              {/* Actionable Executive KPIs Grid */}
              <ActionableKpiGrid analytics={analytics} reports={reports} isLoading={isLoading} />
            </section>
          )}

          {/* GROUP 2: Administrative Approvals & Verification Queues */}
          {(activeSection === "ALL" || activeSection === "APPROVALS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                    {t("2. Administrative Approvals & Verification")}
                  </span>
                  <span className="h-px flex-1 bg-console-border/70 mr-4" />
                </div>
                <div className="hidden sm:flex items-center gap-2 text-xs text-ink-muted font-medium">
                  <span>{summary?.reportsAwaitingApproval?.length ?? 0} {t("reports pending")}</span>
                  <span>·</span>
                  <span>
                    {(summary?.recentRegistrations ?? []).filter((u) => !u.accountStatus || u.accountStatus === "PENDING").length}{" "}
                    {t("signups pending")}
                  </span>
                </div>
              </div>

              {/* Directly visible side-by-side: Reports Awaiting Approval & Citizen Registrations */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <ReportsAwaitingApprovalPanel reports={summary?.reportsAwaitingApproval} />
                <RecentRegistrationsPanel registrations={summary?.recentRegistrations} />
              </div>
            </section>
          )}

          {/* GROUP 3: Immediate Escalation Queue (SLA-Breached & At-Risk Reports) */}
          {(activeSection === "ALL" || activeSection === "ESCALATIONS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {t("3. Incident Escalation & SLA Queue")}
                </span>
                <span className="h-px flex-1 bg-console-border/70" />
              </div>

              <AtRiskReportsPanel reports={analytics?.sla?.breachedReports} />
            </section>
          )}

          {/* GROUP 4: Municipal Operations & Capacity Balance */}
          {(activeSection === "ALL" || activeSection === "OPERATIONS") && (
            <section className="flex flex-col gap-4">
              <div className="flex items-center gap-2 px-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
                  {t("4. Municipal Operations & Service Trends")}
                </span>
                <span className="h-px flex-1 bg-console-border/70" />
              </div>

              {/* Department Workload & Activity Overview Grid */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <DepartmentWorkloadPanel departments={analytics?.departments} />

                <ActivityOverviewCard
                  monthlyTrends={analytics?.monthlyTrends}
                  categoryVolume={categoryVolume}
                  reports={reports}
                  summary={summary}
                />
              </div>
            </section>
          )}
        </>
      )}

      {/* Slide-over Decision Support System (DSS) Recommendations Drawer */}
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
                    {t("Decision Support & Recommendations")}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t("Active municipal alerts, SLA risks, and operational guidance")}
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

            {/* Scrollable Drawer Body with AdminDecisionSupportPanel */}
            <div className="flex-1 overflow-y-auto p-5">
              <AdminDecisionSupportPanel
                recommendations={recommendations}
                onDismiss={dismissRecommendation}
                isLoading={isLoading}
                error={error}
                refreshedAt={refreshedAt}
                onRefresh={refresh}
                isRefreshing={isRefreshing}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


