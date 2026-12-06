import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/app/providers/LanguageProvider";

/**
 * Minimalist 3-Line Decision-Support KPI Cards for Administrative Officials.
 * - Line 1: Card Title
 * - Line 2: Data (Big size)
 * - Line 3: Actionable tagline / status / recommendation
 */
export default function ActionableKpiGrid({ analytics, reports = [], isLoading }) {
  const { t } = useLanguage();
  const [aiTimeFilter, setAiTimeFilter] = useState("all_time");

  const aiCounts = useMemo(() => {
    const now = Date.now();
    const reviewed = reports.filter((r) => r.aiTriaged || r.isAiTriaged || r.aiConfidenceScore != null || r.aiTriageDecision);
    const countWithin = (days) => reviewed.filter((r) => {
      const age = now - new Date(r.createdAt).getTime();
      return Number.isFinite(age) && age >= 0 && age <= days * 86400000;
    }).length;
    return { all_time: reviewed.length, today: countWithin(1), this_week: countWithin(7), this_month: countWithin(30), this_year: countWithin(365) };
  }, [reports]);

  if (isLoading || !analytics) {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-xl border border-console-border/70 bg-surface p-5 animate-pulse"
          />
        ))}
      </div>
    );
  }

  const { speed, sla, csat } = analytics;
  const kpis = [
    {
      id: "sla-breaches",
      title: t("Overdue reports"),
      value: String(sla.breachedCount),
      tone: sla.breachedCount > 0 ? "rose" : sla.atRiskCount > 0 ? "amber" : "emerald",
      description: t("{count} nearing SLA deadline", { count: sla.atRiskCount }),
      to: "/admin/reports",
    },
    {
      id: "ai-review-count",
      title: t("AI reviews"),
      value: String(aiCounts[aiTimeFilter] ?? 0),
      tone: "muted",
      description: t("Stored triage assessments"),
      to: "/admin/reports",
      headerAction: (
        <div className="relative z-10 shrink-0" onClick={(e) => { e.stopPropagation(); e.preventDefault(); }}>
          <select aria-label={t("AI review period")} value={aiTimeFilter} onChange={(e) => setAiTimeFilter(e.target.value)}
            className="h-7 rounded-md border border-console-border bg-surface px-1.5 text-[11px] text-ink-muted focus:outline-none focus:ring-1 focus:ring-brand">
            <option value="all_time">{t("All time")}</option>
            <option value="today">{t("Past 24h")}</option>
            <option value="this_week">{t("Past 7 days")}</option>
            <option value="this_month">{t("Past 30 days")}</option>
            <option value="this_year">{t("Past year")}</option>
          </select>
        </div>
      ),
    },
    {
      id: "resolution-speed",
      title: t("Resolution time"),
      value: speed.hasData ? `${speed.medianHours} h` : "—",
      tone: speed.hasData ? (speed.isAheadOfSla ? "emerald" : "amber") : "muted",
      description: speed.hasData ? t("Median department average") : t("No resolution data"),
      to: "/admin/reports?status=RESOLVED",
    },
    {
      id: "citizen-csat",
      title: t("Citizen satisfaction"),
      value: csat.hasData ? `${csat.positivePercentage}%` : "—",
      tone: "muted",
      description: csat.hasData ? t("4–5 stars · {count} reviews", { count: csat.ratingCount }) : t("No citizen reviews"),
      to: "/admin/citizens",
    },
  ];

  return (
    <div>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {kpis.map((kpi) => (
        <Link
          key={kpi.id}
          to={kpi.to}
          className={cn(
            "group relative flex flex-col rounded-xl border bg-surface p-5 transition-colors duration-150 active:scale-[0.99] select-none",
            kpi.id === "sla-breaches" && kpi.tone === "rose"
              ? "border-rose-400 bg-rose-50 hover:bg-rose-100 dark:border-rose-500 dark:bg-rose-950/40 dark:hover:bg-rose-950/60"
              : kpi.tone === "rose" || kpi.tone === "amber"
              ? "border-amber-400 bg-amber-50/70 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950/30 dark:hover:bg-amber-950/50"
              : "border-slate-400 dark:border-slate-600 hover:border-brand dark:hover:border-brand hover:bg-surface-muted/30"
          )}
        >
          {/* Line 1: Card Title & optional header action */}
          <div className="flex min-h-7 items-center justify-between gap-2">
            <span className={cn(
              "text-[13px] font-medium tracking-tight",
              kpi.id === "sla-breaches" ? "text-ink" : "text-ink-muted group-hover:text-ink"
            )}>
              {kpi.title}
            </span>
            {kpi.headerAction ? (
              kpi.headerAction
            ) : (
              <ArrowUpRight className="size-3.5 shrink-0 text-ink-muted/40 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-brand" />
            )}
          </div>

          {/* Line 2: Big Data */}
          <div className="mb-2 mt-3">
            <span className={cn(
              "font-display text-3xl font-bold tracking-tight tabular-nums leading-none",
              kpi.id === "sla-breaches" && kpi.tone === "rose"
                ? "text-rose-700 dark:text-rose-300"
                : kpi.tone === "rose" || kpi.tone === "amber"
                ? "text-amber-800 dark:text-amber-300"
                : "text-ink"
            )}>
              {kpi.value}
            </span>
          </div>

          {/* Line 3: Supporting context */}
          <p className="text-xs text-ink-muted font-normal leading-5">
            {kpi.description}
          </p>
        </Link>
      ))}
    </div>
    <p className="mt-2 text-xs leading-5 text-ink-muted">{t("Report metrics use {count} loaded reports; resolution time uses department statistics.", { count: reports.length })}</p>
    </div>
  );
}
