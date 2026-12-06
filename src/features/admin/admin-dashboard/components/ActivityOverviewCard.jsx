import { useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ChevronDown, Info, TrendingDown, TrendingUp } from "lucide-react";
import { categoryIcon } from "@/lib/categoryIcons";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { analyzeMonthlyTrends } from "../lib/dashboardAnalytics";

/**
 * Custom Speech-Bubble Tooltip:
 * Dark rounded speech bubble floating above the hovered bar with caret pointer.
 */
function CustomChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const data = payload[0].payload;

  return (
    <div className="relative -translate-y-3 rounded-xl bg-neutral-900 px-3.5 py-2 text-white shadow-xl dark:bg-black border border-white/10 pointer-events-none">
      <p className="text-[11px] font-semibold text-neutral-300">{data.fullMonth ?? label}</p>
      {data.isUpcoming ? (
        <p className="mt-0.5 text-xs text-neutral-400">
          Upcoming month
        </p>
      ) : (
        <div className="mt-0.5 space-y-0.5 font-mono text-xs">
          <p className="font-bold text-white">
            {data.total} <span className="text-[11px] font-normal text-neutral-400">reported</span>
          </p>
          <p className="text-[11px] text-neutral-300">
            {data.resolved} / {data.total}{" "}
            <span className="text-neutral-400">resolved</span>
          </p>
        </div>
      )}
      {/* Downward triangle caret */}
      <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 size-2 rotate-45 bg-neutral-900 border-r border-b border-white/10 dark:bg-black" />
    </div>
  );
}

/**
 * Custom X-Axis Tick:
 * Active current month gets a pill badge highlight.
 */
function CustomXAxisTick({ x, y, payload, currentMonth }) {
  const isCurrent = Boolean(currentMonth && payload.value === currentMonth);
  return (
    <g transform={`translate(${x},${y})`}>
      {isCurrent ? (
        <>
          <rect
            x={-15}
            y={6}
            width={30}
            height={19}
            rx={9.5}
            fill="var(--brand)"
            fillOpacity={0.15}
            stroke="var(--brand)"
            strokeWidth={1}
          />
          <text
            x={0}
            y={19}
            textAnchor="middle"
            fill="var(--brand)"
            fontSize={10.5}
            fontWeight={700}
          >
            {payload.value}
          </text>
        </>
      ) : (
        <text
          x={0}
          y={19}
          textAnchor="middle"
          fill="var(--ink-muted)"
          fontSize={10.5}
          fontWeight={500}
        >
          {payload.value}
        </text>
      )}
    </g>
  );
}

/**
 * Executive Activity & Resolution Overview Card.
 * Modeled after modern executive dashboards with capsule bars, background tracks,
 * top-right [Monthly | By Category] tab switcher, and year selector beside title.
 */
export default function ActivityOverviewCard({
  monthlyTrends,
  categoryVolume = [],
  reports = [],
  summary = null,
}) {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState("monthly"); // 'monthly' | 'categories'
  const [selectedYear, setSelectedYear] = useState(
    () => monthlyTrends?.year ?? new Date().getFullYear()
  );
  const [isYearMenuOpen, setIsYearMenuOpen] = useState(false);

  const trends = useMemo(() => {
    if (monthlyTrends && reports.length === 0 && selectedYear === monthlyTrends.year) {
      return monthlyTrends;
    }
    return analyzeMonthlyTrends(reports, summary ?? {}, selectedYear);
  }, [monthlyTrends, reports, summary, selectedYear]);

  const availableYears = trends.availableYears ?? [selectedYear];

  const sortedCategories = [...categoryVolume].sort((a, b) => b.reportCount - a.reportCount);
  const totalCategoryReports = sortedCategories.reduce((acc, c) => acc + (c.reportCount || 0), 0) || 1;
  const topCategory = sortedCategories[0] ?? { categoryName: "No categories", reportCount: 0 };

  return (
    <div className="flex h-full flex-col justify-between rounded-xl border border-console-border/70 bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
      {/* Top Header: Title + 2026 Dropdown on Left, Tab Switcher in Top Right Corner */}
      <div className="p-5 pb-1">
        <div className="flex items-center justify-between gap-3">
          {/* Left: Card Title + Year Dropdown beside it */}
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-sm font-semibold tracking-tight text-ink truncate">
              {t("Activity & Resolution Overview")}
            </h2>

            {/* Clean Dropdown beside the title */}
            <div className="relative inline-flex">
              <button
                type="button"
                onClick={() => setIsYearMenuOpen(!isYearMenuOpen)}
                className="inline-flex items-center gap-1 rounded-md border border-console-border bg-surface px-2 py-0.5 text-xs font-semibold text-ink shadow-xs hover:bg-surface-muted transition-colors"
                title={t("Select fiscal year")}
              >
                <span>{selectedYear}</span>
                <ChevronDown className="size-3 text-ink-muted" />
              </button>

              {isYearMenuOpen && (
                <div className="absolute left-0 top-full mt-1 z-30 w-24 rounded-lg border border-console-border bg-surface py-1 shadow-lg">
                  {availableYears.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setSelectedYear(yr);
                        setIsYearMenuOpen(false);
                      }}
                      className={cn(
                        "w-full px-3 py-1 text-left text-xs transition-colors hover:bg-surface-muted",
                        selectedYear === yr ? "font-bold text-brand" : "text-ink"
                      )}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: [ Monthly | By Category ] Tab Switcher flush in top right corner */}
          <div className="flex items-center rounded-lg border border-console-border bg-surface-muted/50 p-0.5 text-xs shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("monthly")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-all",
                activeTab === "monthly"
                  ? "bg-surface font-semibold text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t("Monthly")}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("categories")}
              className={cn(
                "rounded-md px-2.5 py-1 font-medium transition-all",
                activeTab === "categories"
                  ? "bg-surface font-semibold text-ink shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t("By Category")}
            </button>
          </div>
        </div>

        {/* Hero Stat & Trend Pill (Lifted close to the chart) */}
        <div className="mt-3 flex items-baseline gap-3">
          <div>
            <span className="block text-xs font-medium text-ink-muted">
              {activeTab === "monthly" ? t("Avg Intake Per Month") : t("Top Impact Category")}
            </span>
            <div className="mt-0.5 flex items-baseline gap-2.5">
              <span className="font-display text-2xl font-bold tracking-tight text-ink tabular-nums">
                {activeTab === "monthly"
                  ? `${trends.avgMonthlyIntake} ${t("Reports/mo")}`
                  : topCategory.categoryName}
              </span>
              {(activeTab !== "monthly" || trends.growthRate != null) && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold border",
                    activeTab === "monthly" && !trends.isPositiveGrowth
                      ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                      : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                  )}
                >
                  {activeTab === "monthly" && !trends.isPositiveGrowth ? (
                    <TrendingDown className="size-3" />
                  ) : (
                    <TrendingUp className="size-3" />
                  )}
                  {activeTab === "monthly"
                    ? trends.growthRate
                    : `${Math.round((topCategory.reportCount / totalCategoryReports) * 100)}% load`}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Chart Content Area — Centered vertically within the card */}
      <div className="flex-1 px-4 py-3 min-h-[250px] flex flex-col justify-center">
        {activeTab === "monthly" ? (
          <ResponsiveContainer width="100%" height={270}>
            <BarChart
              data={trends.series}
              margin={{ top: 10, right: 10, left: -26, bottom: 0 }}
              barGap={4}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="var(--console-border)"
                strokeOpacity={0.6}
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={<CustomXAxisTick currentMonth={trends.currentMonthLabel} />}
                interval={0}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "var(--ink-muted)" }}
                allowDecimals={false}
              />
              <Tooltip
                content={<CustomChartTooltip />}
                cursor={{ fill: "var(--surface-muted)", opacity: 0.4 }}
              />
              {/* Capsule Bars with Background Tracks (Ref 1 & 2) */}
              <Bar
                dataKey="total"
                radius={[5, 5, 5, 5]}
                barSize={18}
                background={{ fill: "var(--surface-muted)", radius: [5, 5, 5, 5] }}
              >
                {trends.series.map((entry, index) => (
                  <Cell
                    key={`bar-cell-${index}`}
                    fill="var(--brand)"
                    fillOpacity={entry.isUpcoming ? 0 : entry.isCurrent ? 1 : 0.75}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        ) : (
          /* Category Breakdown View — Centered vertically within the card */
          <div className="flex flex-col gap-3 py-2 justify-center">
            {sortedCategories.slice(0, 6).map((cat) => {
              const CatIcon = categoryIcon(cat);
              const pct = Math.round((cat.reportCount / totalCategoryReports) * 100);

              return (
                <div key={cat.categoryId ?? cat.categoryName} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-ink truncate">
                      <CatIcon className="size-3.5 shrink-0" style={{ color: cat.colorHex ?? undefined }} />
                      {cat.categoryName}
                    </span>
                    <span className="font-mono text-ink-muted shrink-0 tabular-nums font-semibold">
                      {cat.reportCount} ({pct}%)
                    </span>
                  </div>
                  {/* Capsule Progress Track */}
                  <div className="h-2 w-full rounded-full bg-surface-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${Math.max(6, pct)}%`,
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

      {/* Dedicated Goal & Benchmark Strip Attached at Bottom (Ref 2) */}
      <div className="flex items-center justify-between border-t border-console-border/70 bg-surface-muted/30 px-5 py-3 text-xs text-ink-muted">
        <div className="flex items-center gap-1.5">
          <Info className="size-3.5 text-ink-muted/70" />
          <span className="font-medium text-ink">
            {activeTab === "monthly"
              ? t("Municipal Resolution Target")
              : t("Infrastructure Service Categories")}
          </span>
        </div>
        <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
          {activeTab === "monthly"
            ? t("+{rate}% of annual target resolved", { rate: `${trends.overallResolutionRate}` })
            : t("{count} active categories monitored", { count: `${sortedCategories.length}` })}
        </span>
      </div>
    </div>
  );
}
