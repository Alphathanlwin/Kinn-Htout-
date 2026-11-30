import { Link } from "react-router-dom";
import { ArrowUpRight } from "lucide-react";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { cn } from "@/lib/utils";

/** Four factual department KPIs with the urgent work at the left edge. */
export default function StaffKpiGrid({ analytics, isLoading }) {
  const { t } = useLanguage();
  if (isLoading || !analytics) return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="h-32 animate-pulse rounded-xl border border-slate-400 bg-surface dark:border-slate-600" />)}</div>;
  const { speed, sla, workload, csat } = analytics;
  const kpis = [
    { id: "sla", title: "Overdue reports", value: String(sla.breachedCount), detail: t("{count} nearing SLA deadline", { count: sla.atRiskCount }), tone: sla.breachedCount ? "rose" : sla.atRiskCount ? "amber" : "neutral", to: "/staff?dss=open" },
    { id: "workload", title: "Active reports", value: String(workload.totalActive), detail: t("{count} without assigned staff", { count: workload.unassigned }), tone: workload.unassigned ? "amber" : "neutral", to: "/staff/reports" },
    { id: "speed", title: "Avg. resolution", value: speed.hasData ? `${speed.averageHours} h` : "—", detail: t(speed.hasData ? "Approval to resolution" : "No resolution data"), tone: speed.hasData && !speed.isAheadOfSla ? "amber" : "neutral", to: "/staff/reports?status=RESOLVED" },
    { id: "csat", title: "Citizen satisfaction", value: csat.hasData ? `${csat.positivePercentage}%` : "—", detail: csat.hasData ? t("4–5 stars · {count} reviews", { count: csat.ratingCount }) : t("No citizen reviews"), tone: "neutral", to: "/staff/reports" },
  ];
  return <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">{kpis.map((kpi) => <Link key={kpi.id} to={kpi.to} className={cn("group flex flex-col rounded-xl border p-5 transition-colors", kpi.tone === "rose" ? "border-rose-400 bg-rose-50 hover:bg-rose-100 dark:border-rose-500 dark:bg-rose-950/40" : kpi.tone === "amber" ? "border-amber-400 bg-amber-50/70 hover:bg-amber-100 dark:border-amber-500 dark:bg-amber-950/30" : "border-slate-400 bg-surface hover:border-brand dark:border-slate-600")}>
    <div className="flex min-h-7 items-center justify-between gap-2"><span className="text-[13px] font-medium text-ink-muted">{t(kpi.title)}</span><ArrowUpRight className="size-3.5 shrink-0 text-ink-muted" /></div>
    <span className={cn("mb-2 mt-3 font-display text-3xl font-bold leading-none tracking-tight tabular-nums", kpi.tone === "rose" ? "text-rose-700 dark:text-rose-300" : kpi.tone === "amber" ? "text-amber-800 dark:text-amber-300" : "text-ink")}>{kpi.value}</span>
    <p className="text-xs leading-5 text-ink-muted">{kpi.detail}</p>
  </Link>)}</div>;
}
