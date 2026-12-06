import SimpleBarChart from "@/components/common/SimpleBarChart";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { withDepartmentPreOctBaseline } from "../lib/staffAnalytics";

/** Monthly intake uses department baseline before 2026-10 and live summary counts from 2026-10 onward. */
export default function StaffTrendsCard({ monthlySeries = [], departmentId, departmentName }) {
  const { t } = useLanguage();
  const normalized = withDepartmentPreOctBaseline(monthlySeries, { departmentId, departmentName });
  const series = normalized.map((point) => {
    const date = /^\d{4}-\d{2}$/.test(point.month) ? new Date(`${point.month}-01T00:00:00`) : null;
    return { month: date ? date.toLocaleDateString(undefined, { month: "short", year: "2-digit" }) : point.month, reportCount: Number(point.count ?? point.reportCount ?? 0) };
  });
  const total = series.reduce((sum, point) => sum + point.reportCount, 0);
  const average = series.length ? Math.round(total / series.length * 10) / 10 : null;
  return <section className="flex flex-col rounded-xl border border-slate-400 bg-surface dark:border-slate-600">
    <div className="p-5 pb-2">
      <h2 className="text-sm font-semibold text-ink">{t("Department report intake")}</h2>
      <p className="mt-1 text-xs text-ink-muted">{monthlySeries.length > 0 ? `${monthlySeries[0].month} – ${monthlySeries[monthlySeries.length - 1].month}` : t("No monthly history")}</p>
      <p className="mt-3 text-2xl font-bold tabular-nums text-ink">
        <span className="mr-2 text-xs font-normal text-ink-muted">{t("Average")}</span>
        {average ?? "—"}
        <span className="ml-2 text-xs font-normal text-ink-muted">{t("reports per month")}</span>
      </p>
    </div>
    <div className="flex-1 px-4 py-3">{series.length > 0 ? <SimpleBarChart data={series} xKey="month" yKey="reportCount" height={260} color="rgba(35, 127, 234, 0.78)" /> : <p className="py-8 text-center text-xs text-ink-muted">{t("No monthly history")}</p>}</div>
  </section>;
}
