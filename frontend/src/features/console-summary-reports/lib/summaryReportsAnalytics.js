import { BASELINE_2026_PRE_OCT } from "@/features/admin/admin-dashboard/lib/dashboardAnalytics";
import { getDepartmentPreOctCount } from "@/features/staff/staff-dashboard/lib/staffAnalytics";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const YANGON_TOWNSHIPS = [
  { name: "Mingalar Taung Nyunt", aliases: ["mingalar taung nyunt", "kandawgyi"], center: [16.7945, 96.1665] },
  { name: "North Okkalapa", aliases: ["north okkalapa"], center: [16.8635, 96.1850] },
  { name: "South Okkalapa", aliases: ["south okkalapa"], center: [16.8460, 96.2050] },
  { name: "Botahtaung", aliases: ["botahtaung"], center: [16.7795, 96.1700] },
  { name: "Kyauktada", aliases: ["kyauktada"], center: [16.7745, 96.1605] },
  { name: "Thingangyun", aliases: ["thingangyun"], center: [16.8365, 96.1910] },
  { name: "Mayangone", aliases: ["mayangone"], center: [16.8545, 96.1425] },
  { name: "Sanchaung", aliases: ["sanchaung"], center: [16.8075, 96.1310] },
  { name: "Thanlyin", aliases: ["thanlyin"], center: [16.7420, 96.2500] },
  { name: "Kamayut", aliases: ["kamayut"], center: [16.8275, 96.1315] },
  { name: "Pabedan", aliases: ["pabedan"], center: [16.7775, 96.1560] },
  { name: "Tarmwe", aliases: ["tarmwe", "tamwe"], center: [16.8065, 96.1680] },
  { name: "Hlaing", aliases: ["hlaing"], center: [16.8515, 96.1290] },
  { name: "Insein", aliases: ["insein"], center: [16.8760, 96.1430] },
  { name: "Yankin", aliases: ["yankin"], center: [16.8330, 96.1585] },
  { name: "Bahan", aliases: ["bahan"], center: [16.8095, 96.1520] },
  { name: "Latha", aliases: ["latha"], center: [16.7745, 96.1505] },
  { name: "Dagon", aliases: ["dagon"], center: [16.7940, 96.1445] },
  { name: "Lanmadaw", aliases: ["lanmadaw"], center: [16.7755, 96.1440] },
  { name: "Pazundaung", aliases: ["pazundaung"], center: [16.7830, 96.1755] },
  { name: "Thaketa", aliases: ["thaketa"], center: [16.7935, 96.2010] },
];

const IGNORED_SEGMENTS = new Set(["yangon", "yangon city", "myanmar", "township"]);

export const HOTSPOT_TIERS = {
  HOTSPOT: {
    key: "HOTSPOT",
    label: "Hotspot (Critical)",
    shortLabel: "Hotspot",
    color: "#EF4444",
    fillColor: "#EF4444",
    badgeClass: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
    dotClass: "bg-red-500",
  },
  HIGH: {
    key: "HIGH",
    label: "High Volume",
    shortLabel: "High",
    color: "#F97316",
    fillColor: "#F97316",
    badgeClass: "border-orange-500/30 bg-orange-500/10 text-orange-600 dark:text-orange-400",
    dotClass: "bg-orange-500",
  },
  MODERATE: {
    key: "MODERATE",
    label: "Moderate",
    shortLabel: "Moderate",
    color: "#EAB308",
    fillColor: "#EAB308",
    badgeClass: "border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400",
    dotClass: "bg-yellow-500",
  },
  LOW: {
    key: "LOW",
    label: "Low Volume",
    shortLabel: "Low",
    color: "#3B82F6",
    fillColor: "#3B82F6",
    badgeClass: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
    dotClass: "bg-blue-500",
  },
};

/**
 * Extracts a canonical Yangon township name from a report's `addressText`.
 * Checks comma-separated segments from right to left first (where townships
 * normally sit) before falling back to full-string alias matching.
 */
export function extractTownship(addressText) {
  if (!addressText || typeof addressText !== "string") return "Other Area";
  const segments = addressText
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && !IGNORED_SEGMENTS.has(s.toLowerCase()));

  for (let i = segments.length - 1; i >= 0; i--) {
    const segLower = segments[i].toLowerCase().replace(/\btownship\b/g, "").trim();
    const match = YANGON_TOWNSHIPS.find((t) =>
      t.aliases.some((alias) => segLower === alias || segLower.includes(alias))
    );
    if (match) return match.name;
  }

  const lower = addressText.toLowerCase();
  const fallbackMatch = YANGON_TOWNSHIPS.find((t) =>
    t.aliases.some((alias) => lower.includes(alias))
  );
  if (fallbackMatch) return fallbackMatch.name;

  return segments[segments.length - 1] || "Other Area";
}

function getTierForCount(count, maxCount) {
  if (maxCount <= 0) return HOTSPOT_TIERS.LOW;
  const ratio = count / maxCount;
  if (ratio >= 0.75) return HOTSPOT_TIERS.HOTSPOT;
  if (ratio >= 0.5) return HOTSPOT_TIERS.HIGH;
  if (ratio >= 0.25) return HOTSPOT_TIERS.MODERATE;
  return HOTSPOT_TIERS.LOW;
}

function getCategoryActionAdvice(categoryName = "") {
  const lower = categoryName.toLowerCase();
  if (lower.includes("garbage") || lower.includes("dumping") || lower.includes("cleansing")) {
    return "Increase scheduled collection frequency and deploy mobile anti-dumping patrols in recurring wards.";
  }
  if (lower.includes("road") || lower.includes("pothole") || lower.includes("footpath")) {
    return "Batch nearby pavement/pothole repairs by township corridor to clear multiple tickets per crew dispatch.";
  }
  if (lower.includes("drain") || lower.includes("flood")) {
    return "Prioritize preventive culvert desilting and storm-drain clearing before peak rainfall windows.";
  }
  if (lower.includes("water") || lower.includes("pipe")) {
    return "Schedule pressure/leak diagnostics on aging distribution mains in affected streets.";
  }
  if (lower.includes("light") || lower.includes("power") || lower.includes("cable")) {
    return "Assign YESC rapid-response electrical crews to restore street lighting and secure exposed wiring.";
  }
  if (lower.includes("building") || lower.includes("construction")) {
    return "Conduct structural safety inspections and issue compliance notices on flagged structures.";
  }
  if (lower.includes("park") || lower.includes("tree")) {
    return "Schedule preventive tree trimming and playground equipment safety checks in high-footfall parks.";
  }
  return "Allocate dedicated inspection and field-dispatch capacity to reduce turnaround time for this category.";
}

function daysInMonth(year, monthIndex0) {
  return new Date(year, monthIndex0 + 1, 0).getDate();
}

function getPreviousMonthBaseline({ year, monthIdx, allReports, isDepartmentScoped, departmentScope }) {
  const prevDate = new Date(year, monthIdx - 1, 1);
  const prevYear = prevDate.getFullYear();
  const prevMonthIdx = prevDate.getMonth();
  const prevMonthKey = `${prevYear}-${String(prevMonthIdx + 1).padStart(2, "0")}`;

  // Count live reports in the previous month first
  let livePrevCount = 0;
  for (const r of allReports) {
    if (!r?.createdAt) continue;
    const d = new Date(r.createdAt);
    if (Number.isNaN(d.getTime())) continue;
    if (d.getFullYear() === prevYear && d.getMonth() === prevMonthIdx) {
      livePrevCount += 1;
    }
  }

  let count = livePrevCount;
  let source = "live";
  if (count === 0 && prevMonthKey < "2026-10") {
    if (isDepartmentScoped) {
      const deptBaseline = getDepartmentPreOctCount(prevMonthKey, departmentScope);
      if (deptBaseline != null) {
        count = deptBaseline;
        source = "baseline";
      }
    } else if (prevYear === 2026 && BASELINE_2026_PRE_OCT[prevMonthIdx]) {
      count = BASELINE_2026_PRE_OCT[prevMonthIdx].total;
      source = "baseline";
    }
  }

  return {
    monthKey: prevMonthKey,
    label: `${MONTH_NAMES[prevMonthIdx]} ${prevYear}`,
    shortLabel: MONTH_NAMES[prevMonthIdx].slice(0, 3),
    count,
    source,
  };
}

/**
 * Computes the monthly summary report (defaulting to October 2026) including:
 * hotspot townships, ranked issue types, daily average, previous-month delta,
 * color-coded township zones for map rendering, and suggested actions.
 */
export function computeMonthlySummaryReport(
  reports = [],
  {
    targetMonth = "2026-10",
    isDepartmentScoped = false,
    departmentId = null,
    departmentName = null,
  } = {}
) {
  const [yearStr, monthStr] = targetMonth.split("-");
  const year = Number(yearStr) || 2026;
  const monthIdx = Math.max(0, Math.min(11, (Number(monthStr) || 10) - 1));
  const totalDays = daysInMonth(year, monthIdx);

  const monthReports = reports.filter((r) => {
    if (!r?.createdAt) return false;
    const d = new Date(r.createdAt);
    return !Number.isNaN(d.getTime()) && d.getFullYear() === year && d.getMonth() === monthIdx;
  });

  const totalCount = monthReports.length;
  const averagePerDay = Math.round((totalCount / totalDays) * 100) / 100;

  let resolvedCount = 0;
  let openCount = 0;
  let pendingCount = 0;
  let urgentCount = 0;
  const categoryMap = new Map();
  const townshipMap = new Map();
  const dayCounts = new Map();

  for (const r of monthReports) {
    if (r.status === "RESOLVED" || r.status === "CLOSED") {
      resolvedCount += 1;
    } else if (r.status === "PENDING_APPROVAL") {
      pendingCount += 1;
      openCount += 1;
    } else if (r.status !== "REJECTED") {
      openCount += 1;
    }

    if (r.priority === "URGENT" || r.priority === "HIGH") {
      urgentCount += 1;
    }

    const d = new Date(r.createdAt);
    const dayKey = d.getDate();
    dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);

    // Issue type (category) aggregation
    const catName = r.categoryName || "Uncategorized";
    const catEntry = categoryMap.get(catName) ?? {
      name: catName,
      colorHex: r.categoryColor ?? null,
      icon: r.categoryIcon ?? null,
      count: 0,
      openCount: 0,
      resolvedCount: 0,
    };
    catEntry.count += 1;
    if (r.status === "RESOLVED" || r.status === "CLOSED") catEntry.resolvedCount += 1;
    else if (r.status !== "REJECTED") catEntry.openCount += 1;
    categoryMap.set(catName, catEntry);

    // Township aggregation
    const township = extractTownship(r.addressText);
    const tEntry = townshipMap.get(township) ?? {
      township,
      count: 0,
      openCount: 0,
      resolvedCount: 0,
      urgentCount: 0,
      latSum: 0,
      lngSum: 0,
      coordCount: 0,
      categories: new Map(),
      reports: [],
    };
    tEntry.count += 1;
    if (r.status === "RESOLVED" || r.status === "CLOSED") tEntry.resolvedCount += 1;
    else if (r.status !== "REJECTED") tEntry.openCount += 1;
    if (r.priority === "URGENT" || r.priority === "HIGH") tEntry.urgentCount += 1;
    if (r.latitude != null && r.longitude != null) {
      tEntry.latSum += Number(r.latitude);
      tEntry.lngSum += Number(r.longitude);
      tEntry.coordCount += 1;
    }
    tEntry.categories.set(catName, (tEntry.categories.get(catName) ?? 0) + 1);
    tEntry.reports.push(r);
    townshipMap.set(township, tEntry);
  }

  const issueTypes = [...categoryMap.values()]
    .map((c) => ({
      ...c,
      sharePercent: totalCount > 0 ? Math.round((c.count / totalCount) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const rawTownships = [...townshipMap.values()].sort(
    (a, b) => b.count - a.count || b.urgentCount - a.urgentCount || a.township.localeCompare(b.township)
  );
  const maxTownshipCount = rawTownships[0]?.count ?? 0;

  const townships = rawTownships.map((entry, idx) => {
    const known = YANGON_TOWNSHIPS.find((t) => t.name === entry.township);
    const latitude =
      entry.coordCount > 0
        ? entry.latSum / entry.coordCount
        : known?.center[0] ?? 16.8409;
    const longitude =
      entry.coordCount > 0
        ? entry.lngSum / entry.coordCount
        : known?.center[1] ?? 96.1735;
    const tier = getTierForCount(entry.count, maxTownshipCount);
    const topCategoryEntry = [...entry.categories.entries()].sort((a, b) => b[1] - a[1])[0];

    return {
      rank: idx + 1,
      township: entry.township,
      count: entry.count,
      sharePercent: totalCount > 0 ? Math.round((entry.count / totalCount) * 100) : 0,
      openCount: entry.openCount,
      resolvedCount: entry.resolvedCount,
      urgentCount: entry.urgentCount,
      latitude,
      longitude,
      tier,
      radiusMeters: 750 + Math.round((entry.count / Math.max(1, maxTownshipCount)) * 750),
      topCategory: topCategoryEntry?.[0] ?? "—",
      topCategoryCount: topCategoryEntry?.[1] ?? 0,
    };
  });

  const hotspot = townships[0] ?? null;
  const topIssueType = issueTypes[0] ?? null;

  const previousMonth = getPreviousMonthBaseline({
    year,
    monthIdx,
    allReports: reports,
    isDepartmentScoped,
    departmentScope: { departmentId, departmentName },
  });
  const diffCount = totalCount - previousMonth.count;
  const diffPercent =
    previousMonth.count > 0
      ? Math.round((diffCount / previousMonth.count) * 1000) / 10
      : null;

  const peakDayEntry = [...dayCounts.entries()].sort((a, b) => b[1] - a[1])[0] ?? null;

  const suggestedActions = [];
  if (hotspot) {
    suggestedActions.push({
      id: "hotspot-deployment",
      priority: "HIGH",
      title: `Prioritize field coverage in ${hotspot.township}`,
      detail: `${hotspot.township} recorded the highest volume (${hotspot.count} issues, ${hotspot.sharePercent}% of ${MONTH_NAMES[monthIdx]}), led by ${hotspot.topCategory}.`,
    });
  }
  if (topIssueType) {
    suggestedActions.push({
      id: "top-issue-mitigation",
      priority: "HIGH",
      title: `Target recurring "${topIssueType.name}" incidents`,
      detail: `${topIssueType.name} accounts for ${topIssueType.count} of ${totalCount} reports (${topIssueType.sharePercent}%). ${getCategoryActionAdvice(topIssueType.name)}`,
    });
  }
  if (openCount > 0) {
    suggestedActions.push({
      id: "clear-open-backlog",
      priority: urgentCount > 0 ? "URGENT" : "NORMAL",
      title: `Clear ${openCount} unresolved ${MONTH_NAMES[monthIdx]} ticket${openCount === 1 ? "" : "s"}`,
      detail: `${pendingCount > 0 ? `${pendingCount} still awaiting approval and ` : ""}${openCount - pendingCount} assigned/in-progress${urgentCount > 0 ? ` (${urgentCount} high/urgent priority)` : ""}. Follow up to prevent carry-over SLA breaches.`,
    });
  }
  if (previousMonth.count > 0) {
    if (diffCount > 0) {
      suggestedActions.push({
        id: "volume-surge-planning",
        priority: "NORMAL",
        title: `Scale crew capacity for +${diffCount} report surge`,
        detail: `${MONTH_NAMES[monthIdx]} intake rose by +${diffCount} (${diffPercent >= 0 ? "+" : ""}${diffPercent}%) compared to ${previousMonth.shortLabel} (${previousMonth.count}). Pre-stage resources in red/orange hotspot townships.`,
      });
    } else if (diffCount < 0) {
      suggestedActions.push({
        id: "sustain-reduction",
        priority: "NORMAL",
        title: `Maintain preventive sweeps after ${diffCount} report drop`,
        detail: `Volume decreased by ${Math.abs(diffCount)} (${diffPercent}%) vs ${previousMonth.shortLabel} (${previousMonth.count}). Keep routine patrols active in ${hotspot?.township ?? "top wards"}.`,
      });
    }
  }

  return {
    monthKey: targetMonth,
    monthLabel: `${MONTH_NAMES[monthIdx]} ${year}`,
    shortMonthLabel: MONTH_NAMES[monthIdx].slice(0, 3),
    totalDays,
    totalCount,
    resolvedCount,
    openCount,
    pendingCount,
    urgentCount,
    resolutionRate: totalCount > 0 ? Math.round((resolvedCount / totalCount) * 100) : 0,
    averagePerDay,
    peakDay: peakDayEntry
      ? { day: peakDayEntry[0], label: `${MONTH_NAMES[monthIdx].slice(0, 3)} ${peakDayEntry[0]}`, count: peakDayEntry[1] }
      : null,
    previousMonth,
    diffCount,
    diffPercent,
    hotspot,
    topIssueType,
    issueTypes,
    townships,
    suggestedActions,
    reports: monthReports,
  };
}
