import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Calendar,
  Flame,
  Layers,
  Lightbulb,
  MapPin,
  RefreshCw,
  TrendingDown,
  TrendingUp,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { useDepartmentName } from "@/hooks/useDepartmentName";
import { ROLES } from "@/lib/rbac";
import { categoryIcon } from "@/lib/categoryIcons";
import { cn } from "@/lib/utils";
import { getAllReportRecords } from "@/features/console-reports/api/reportSnapshotApi";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TownshipHotspotMap from "./TownshipHotspotMap";
import { computeMonthlySummaryReport } from "../lib/summaryReportsAnalytics";

const MONTH_OPTIONS = [
  { value: "2026-10", label: "October 2026" },
  { value: "2026-11", label: "November 2026" },
];

export default function SummaryReportsPage() {
  const { t } = useLanguage();
  const { user, role } = useAuth();
  const isStaff = role === ROLES.STAFF;
  const departmentName = useDepartmentName(user?.departmentId);
  const reportsPath = role === ROLES.ADMIN ? "/admin/reports" : "/staff/reports";

  const [reports, setReports] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState("2026-10");
  const [selectedTownship, setSelectedTownship] = useState(null);

  const loadReports = useCallback(async (isManual = false) => {
    if (isManual) setIsRefreshing(true);
    else setIsLoading(true);
    try {
      const list = await getAllReportRecords();
      setReports(list);
      setError(null);
    } catch (err) {
      setError(err?.response?.data?.message ?? err.message ?? "Unable to load summary report data.");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadReports(false);
  }, [loadReports]);

  const summary = useMemo(
    () =>
      computeMonthlySummaryReport(reports, {
        targetMonth: selectedMonth,
        isDepartmentScoped: isStaff,
        departmentId: user?.departmentId,
        departmentName,
      }),
    [reports, selectedMonth, isStaff, user?.departmentId, departmentName]
  );

  // Reset selected township when month changes or select top hotspot
  useEffect(() => {
    setSelectedTownship(summary.hotspot?.township ?? null);
  }, [selectedMonth, summary.hotspot?.township]);

  const diffSign = summary.diffCount > 0 ? "+" : "";
  const isPositiveDiff = summary.diffCount >= 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Header + Month Selector */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
            {t("Summary Reports")}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {isStaff && departmentName
              ? `${t(departmentName)} — ${t("Monthly hotspot analysis, issue breakdown, and recommended actions.")}`
              : t("City-wide monthly hotspot analysis, issue breakdown, and recommended actions.")}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-44 h-9 rounded-xl border-console-border bg-surface text-xs font-semibold text-ink shadow-xs">
              <Calendar className="size-3.5 text-brand mr-1.5 shrink-0" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTH_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value} className="text-xs">
                  {t(opt.label)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <button
            type="button"
            onClick={() => loadReports(true)}
            disabled={isRefreshing}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-console-border bg-surface px-3 text-xs font-semibold text-ink shadow-xs transition-colors hover:bg-surface-muted disabled:opacity-50"
          >
            <RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin text-brand")} />
            <span>{t("Refresh")}</span>
          </button>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      ) : isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[0, 1, 2, 3].map((idx) => (
            <div key={idx} className="h-32 rounded-xl border border-console-border/70 bg-surface p-5 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* 1. Executive Summary KPI Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Hotspot Township */}
            <div className="rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">
                  {t("{month} Hotspot", { month: summary.shortMonthLabel })}
                </span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <Flame className="size-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-xl font-bold tracking-tight text-ink truncate">
                {summary.hotspot?.township ?? t("No data")}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {summary.hotspot
                  ? `${summary.hotspot.count} issues (${summary.hotspot.sharePercent}%) · ${summary.hotspot.topCategory}`
                  : t("No reports recorded for this month")}
              </p>
            </div>

            {/* Most Frequent Issue Type */}
            <div className="rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">{t("Top Issue Type")}</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-brand/10 text-brand">
                  <Layers className="size-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-lg font-bold tracking-tight text-ink truncate" title={summary.topIssueType?.name}>
                {summary.topIssueType?.name ?? t("No data")}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {summary.topIssueType
                  ? `${summary.topIssueType.count} reports (${summary.topIssueType.sharePercent}% of total)`
                  : t("No issue categories recorded")}
              </p>
            </div>

            {/* Average Reports Per Day */}
            <div className="rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">{t("Average Reports / Day")}</span>
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Calendar className="size-4" />
                </span>
              </div>
              <p className="mt-2 font-display text-2xl font-bold tracking-tight text-ink tabular-nums">
                {summary.averagePerDay}{" "}
                <span className="text-xs font-normal text-ink-muted">{t("reports/day")}</span>
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {`${summary.totalCount} total across ${summary.totalDays} days`}
                {summary.peakDay ? ` · Peak ${summary.peakDay.label} (${summary.peakDay.count})` : ""}
              </p>
            </div>

            {/* Difference vs Previous Month (Sep) */}
            <div className="rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">
                  {t("vs. {prev}", { prev: summary.previousMonth.shortLabel })}
                </span>
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-lg",
                    isPositiveDiff
                      ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                  )}
                >
                  {isPositiveDiff ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
                </span>
              </div>
              <div className="mt-2 flex items-baseline gap-2">
                <span className="font-display text-2xl font-bold tracking-tight text-ink tabular-nums">
                  {diffSign}{summary.diffCount}
                </span>
                {summary.diffPercent != null && (
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums",
                      isPositiveDiff
                        ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    )}
                  >
                    {summary.diffPercent >= 0 ? "+" : ""}{summary.diffPercent}%
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                {`${summary.shortMonthLabel}: ${summary.totalCount} vs ${summary.previousMonth.shortLabel}: ${summary.previousMonth.count}`}
              </p>
            </div>
          </section>

          {/* 2. Township Hotspot Map & Ranked Areas */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 flex flex-col rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-sm font-semibold tracking-tight text-ink">
                    {t("{month} Township Hotspot Map", { month: summary.monthLabel })}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t("Areas ranked from highest to lowest issue density: Red (Hotspot), Orange (High), Yellow (Moderate), Blue (Low).")}
                  </p>
                </div>
                <span className="text-xs font-mono text-ink-muted">
                  {summary.townships.length} {t("townships")}
                </span>
              </div>

              <div className="h-[420px] w-full">
                {summary.townships.length > 0 ? (
                  <TownshipHotspotMap
                    townships={summary.townships}
                    selectedTownship={selectedTownship}
                    onSelectTownship={setSelectedTownship}
                  />
                ) : (
                  <div className="flex h-full items-center justify-center rounded-xl border border-dashed border-console-border text-xs text-ink-muted">
                    {t("No geotagged reports found for {month}.", { month: summary.monthLabel })}
                  </div>
                )}
              </div>
            </div>

            {/* Ranked Townships Panel */}
            <div className="flex flex-col rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-sm font-semibold tracking-tight text-ink">
                  {t("Township Ranking")}
                </h2>
                <span className="text-xs text-ink-muted">{t("Most to least")}</span>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto max-h-[420px] pr-1">
                {summary.townships.length === 0 ? (
                  <p className="py-12 text-center text-xs text-ink-muted">{t("No township data")}</p>
                ) : (
                  summary.townships.map((item) => {
                    const isSelected = selectedTownship === item.township;
                    return (
                      <button
                        key={item.township}
                        type="button"
                        onClick={() => setSelectedTownship(item.township)}
                        className={cn(
                          "flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all",
                          isSelected
                            ? "border-brand bg-brand/5 ring-1 ring-brand/30"
                            : "border-console-border/70 bg-surface hover:bg-surface-muted/60"
                        )}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className={cn("size-2.5 shrink-0 rounded-full", item.tier.dotClass)} />
                            <span className="truncate text-xs font-semibold text-ink">
                              {item.rank}. {item.township}
                            </span>
                          </div>
                          <p className="mt-1 truncate pl-4 text-[11px] text-ink-muted">
                            {item.topCategory} · {item.openCount} open / {item.resolvedCount} resolved
                          </p>
                        </div>

                        <div className="flex flex-col items-end shrink-0 gap-1">
                          <span className="font-mono text-xs font-bold text-ink tabular-nums">
                            {item.count} ({item.sharePercent}%)
                          </span>
                          <span
                            className={cn(
                              "rounded-full border px-2 py-0.2 text-[10px] font-semibold",
                              item.tier.badgeClass
                            )}
                          >
                            {item.tier.shortLabel}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </section>

          {/* 3. Most Frequent Issue Types & Suggested Actions */}
          <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Most Frequent Issue Types */}
            <div className="flex flex-col rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-semibold tracking-tight text-ink">
                    {t("Most Frequent Issue Types")}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t("Category volume breakdown for {month}", { month: summary.monthLabel })}
                  </p>
                </div>
                <span className="text-xs font-mono text-ink-muted">
                  {summary.issueTypes.length} {t("categories")}
                </span>
              </div>

              {summary.issueTypes.length === 0 ? (
                <p className="py-10 text-center text-xs text-ink-muted">{t("No issues recorded")}</p>
              ) : (
                <div className="space-y-3.5">
                  {summary.issueTypes.map((cat) => {
                    const CatIcon = categoryIcon({ categoryName: cat.name, categoryIcon: cat.icon });
                    return (
                      <div key={cat.name} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="flex items-center gap-2 font-medium text-ink truncate">
                            <CatIcon
                              className="size-3.5 shrink-0"
                              style={{ color: cat.colorHex || "var(--brand)" }}
                            />
                            <span className="truncate">{cat.name}</span>
                          </span>
                          <span className="shrink-0 font-mono font-semibold text-ink-muted tabular-nums">
                            {cat.count} ({cat.sharePercent}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-surface-muted">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(5, cat.sharePercent)}%`,
                              backgroundColor: cat.colorHex || "var(--brand)",
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Suggested Actions */}
            <div className="flex flex-col rounded-xl border border-console-border/70 bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-sm font-semibold tracking-tight text-ink">
                    {t("Suggested Actions")}
                  </h2>
                  <p className="text-xs text-ink-muted">
                    {t("Operational recommendations based on {month} hotspots and trends", { month: summary.shortMonthLabel })}
                  </p>
                </div>
                <span className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
                  <Lightbulb className="size-4" />
                </span>
              </div>

              {summary.suggestedActions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-ink-muted">
                  <CheckCircle2 className="size-7 text-emerald-500 mb-2" />
                  <span>{t("No urgent actions required for this period.")}</span>
                </div>
              ) : (
                <div className="flex-1 space-y-3">
                  {summary.suggestedActions.map((action) => (
                    <div
                      key={action.id}
                      className="rounded-xl border border-console-border/70 bg-surface-muted/40 p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {action.priority === "URGENT" ? (
                            <AlertTriangle className="size-4 shrink-0 text-rose-500" />
                          ) : (
                            <MapPin className="size-4 shrink-0 text-brand" />
                          )}
                          <h3 className="text-xs font-semibold text-ink">{action.title}</h3>
                        </div>
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase",
                            action.priority === "URGENT"
                              ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                              : action.priority === "HIGH"
                              ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                              : "bg-brand/15 text-brand"
                          )}
                        >
                          {action.priority}
                        </span>
                      </div>
                      <p className="mt-1.5 pl-6 text-xs leading-relaxed text-ink-muted">
                        {action.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              <div className="mt-4 flex items-center justify-between border-t border-console-border/70 pt-3 text-xs">
                <span className="text-ink-muted">
                  {t("Resolution rate:")}{" "}
                  <strong className="text-ink tabular-nums">{summary.resolutionRate}%</strong>{" "}
                  ({summary.resolvedCount}/{summary.totalCount})
                </span>
                <Link
                  to={reportsPath}
                  className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                >
                  <span>{t("Open Reports Queue")}</span>
                  <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
