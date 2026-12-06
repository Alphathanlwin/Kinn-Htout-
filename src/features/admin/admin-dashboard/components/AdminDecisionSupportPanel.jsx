import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, RefreshCw, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/app/providers/LanguageProvider";

/** Read-only decision support. Only report-detail actions mutate assignments/status. */
export default function AdminDecisionSupportPanel({
  recommendations = [], onDismiss, isLoading = false,
  error, refreshedAt, onRefresh, isRefreshing = false,
}) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("ALL");
  const [visibleCount, setVisibleCount] = useState(5);
  const filtered = recommendations.filter((r) => filter === "ALL" || r.severity === filter);
  const reportCount = recommendations.filter((r) => r.reportId != null).length;
  const criticalCount = recommendations.filter((r) => r.severity === "CRITICAL").length;
  const warningCount = recommendations.filter((r) => r.severity === "WARNING").length;
  const chooseFilter = (value) => { setFilter(value); setVisibleCount(5); };

  if (isLoading) return <div className="rounded-xl border border-console-border bg-surface p-5 text-sm text-ink-muted" role="status">{t("Loading decision support…")}</div>;

  return (
    <section className="flex flex-col gap-4">
      <div className="rounded-xl border border-console-border bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold text-ink"><Sparkles className="size-4 text-brand" />{t("Priority queue")}</h2>
            <p className="mt-1 text-xs text-ink-muted">{t("{count} reports need attention", { count: reportCount })}{refreshedAt ? ` · ${t("Updated")} ${new Date(refreshedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}` : ""}</p>
          </div>
          {onRefresh && <button type="button" onClick={() => onRefresh()} disabled={isRefreshing} className="inline-flex items-center gap-1.5 rounded-lg border border-console-border bg-surface px-3 py-2 text-xs font-semibold text-brand disabled:opacity-50"><RefreshCw className={cn("size-3.5", isRefreshing && "animate-spin")} />{t(isRefreshing ? "Refreshing…" : "Refresh")}</button>}
        </div>
        <details className="mt-3 border-t border-console-border pt-2 text-xs text-ink-muted">
          <summary className="cursor-pointer py-1 font-medium text-brand">{t("How reports are prioritized")}</summary>
          <p className="mt-2 leading-5">{t("Overdue first, then priority (Urgent → Low), then longest overdue. Open each report to act.")}</p>
          <p className="mt-1 leading-5">{t("SLA starts at submission: Urgent 24h · High 48h · Normal 72h · Low 168h. Workload counts are not staff capacity.")}</p>
        </details>
      </div>

      {error ? (
        <div role="alert" className="rounded-xl border border-amber-400 bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          <p className="font-semibold">{t("Decision support could not refresh")}</p>
          <p className="mt-1">{error}</p>
          <p className="mt-1 text-xs">{t("Recommendations are paused until a complete snapshot is available. Refresh to retry.")}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2" aria-label={t("Recommendation severity")}>
            {[["ALL", "All", recommendations.length], ["CRITICAL", "Critical", criticalCount], ["WARNING", "Warnings", warningCount]].map(([value, label, count]) => (
              <button key={value} type="button" aria-pressed={filter === value} onClick={() => chooseFilter(value)} className={cn("rounded-lg border px-3 py-1.5 text-xs font-semibold", filter === value ? "border-brand bg-brand/10 text-brand" : "border-console-border text-ink-muted hover:text-ink")}>{t(label)} ({count})</button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-console-border bg-surface p-5 text-sm text-ink-muted">
              {t(filter === "ALL" ? "No recommendations for the current database snapshot." : "No recommendations match this filter.")}
            </div>
          ) : filtered.slice(0, visibleCount).map((rec) => (
            <article key={rec.id} aria-label={rec.title} className="overflow-hidden rounded-xl border border-slate-300 bg-surface dark:border-slate-600">
              <div className="p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  {rec.rank != null && <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-muted text-sm font-bold text-ink" aria-label={t("Rank {rank}", { rank: rec.rank })}>#{rec.rank}</span>}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2 text-[11px]">
                      {rec.reportCode && <span className="font-medium text-ink-muted">{rec.reportCode}</span>}
                      <span className={cn("rounded-md px-2 py-0.5 font-semibold", rec.severity === "CRITICAL" ? "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300" : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300")}>{t(rec.category === "SLA_BREACH" ? "Overdue" : rec.category === "SLA_RISK" ? "At risk" : "Review queue")}</span>
                    </div>
                    <h3 className="text-base font-semibold leading-6 text-ink">{rec.title}</h3>
                  </div>
                </div>

                {rec.timing && <div className={cn("mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg px-3 py-2.5", rec.severity === "CRITICAL" ? "bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300" : "bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-300")}>
                  <span className="text-lg font-bold tracking-tight">{rec.timing}</span>
                  <span className="text-xs font-semibold">{t(rec.priority)} · {rec.targetHours}h {t("SLA")}</span>
                </div>}

                {(rec.owner || rec.department) && <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{t("Who should act")}</p>
                    <p className="mt-1 text-sm font-semibold leading-5 text-ink">{rec.owner || rec.department}</p>
                  </div>
                  {rec.department && <div>
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-muted">{t("Department")}</p>
                    <p className="mt-1 text-sm leading-5 text-ink">{rec.department}</p>
                  </div>}
                </div>}

                {(rec.departmentOpenCount != null || rec.staffOpenCount != null) && <p className="mt-3 text-xs leading-5 text-ink-muted">
                  <span className="font-medium">{t("Open workload:")} </span>
                  {rec.departmentOpenCount != null && t("{count} in department", { count: rec.departmentOpenCount })}
                  {rec.staffOpenCount != null && ` · ${t("{count} assigned to staff", { count: rec.staffOpenCount })}`}
                </p>}

                <details className="mt-3 border-t border-console-border pt-2 text-xs text-ink-muted">
                  <summary className="cursor-pointer py-1.5 font-medium text-brand">{t("Why this needs attention")}</summary>
                  <p className="mt-1 leading-5">{rec.reason}</p>
                  {rec.evidence?.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-4 leading-5">{rec.evidence.map((item, index) => <li key={index}>{item}</li>)}</ul>}
                  {rec.limitation && <p className="mt-2 leading-5">{rec.limitation}</p>}
                </details>
              </div>

              <div className="border-t border-console-border bg-surface-muted/40 px-4 py-3 sm:px-5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{t("Recommended next step")}</p>
                <p className="mt-1 text-sm leading-5 text-ink">{rec.suggestedAction}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                  {rec.acknowledged ? <span className="inline-flex items-center gap-1 text-xs text-ink-muted"><Check className="size-3.5" />{t("Reviewed · still open")}</span>
                    : onDismiss ? <button type="button" onClick={() => onDismiss(rec.id)} className="py-2 text-xs font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline">{t("Mark reviewed")}</button> : <span />}
                  {rec.actionLink && <Link to={rec.actionLink} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-hover sm:w-auto">{t(rec.actionLabel || "Open report")}<ArrowRight className="size-4" /></Link>}
                </div>
              </div>
            </article>
          ))}
          {filtered.length > visibleCount && <button type="button" onClick={() => setVisibleCount((n) => n + 5)} className="rounded-lg border border-console-border px-3 py-2 text-xs font-semibold text-brand">{t("Show more ({count} remaining)", { count: filtered.length - visibleCount })}</button>}
        </>
      )}
    </section>
  );
}
