import { useEffect } from "react";
import { Search } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { ROLES } from "@/lib/rbac";
import PageHeader from "@/components/common/PageHeader";
import EmptyState from "@/components/common/EmptyState";
import StatusBadge from "@/components/common/StatusBadge";
import PriorityBadge from "@/components/common/PriorityBadge";
import ReviewTypeBadge from "@/components/common/ReviewTypeBadge";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { useConsoleReportsList } from "../hooks/useConsoleReportsList";
import { useLanguage } from "@/app/providers/LanguageProvider";
import { REPORT_PRIORITY } from "@/lib/constants";

const STATUS_FILTERS = [
  { value: "ALL", label: "All statuses" },
  { value: "PENDING_APPROVAL", label: "Pending approval" },
  { value: "ASSIGNED", label: "Assigned" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "RESOLVED", label: "Resolved" },
  { value: "CLOSED", label: "Closed" },
  { value: "REJECTED", label: "Rejected" },
];

const PRIORITY_FILTERS = [
  { value: "ALL", label: "All priorities" },
  ...Object.keys(REPORT_PRIORITY).map((value) => ({ value, label: REPORT_PRIORITY[value].label })),
];

const formatDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "—";

export default function ConsoleReportsPage() {
  const { t } = useLanguage();
  const { role } = useAuth();
  const isAdmin = role === ROLES.ADMIN;
  const basePath = isAdmin ? "/admin/reports" : "/staff/reports";
  const [searchParams] = useSearchParams();

  const {
    reports,
    totalElements,
    totalPages,
    page,
    setPage,
    pageSize,
    isLoading,
    error,
    search,
    setSearch,
    status,
    setStatus,
    categoryId,
    setCategoryId,
    departmentId,
    setDepartmentId,
    priority,
    setPriority,
    categories,
    departments,
  } = useConsoleReportsList({
    status: searchParams.get("status") ?? undefined,
    departmentId: searchParams.get("departmentId") ?? undefined,
  });

  useEffect(() => {
    setStatus(searchParams.get("status") ?? "ALL");
    setDepartmentId(searchParams.get("departmentId") ?? "ALL");
  }, [searchParams, setStatus, setDepartmentId]);

  const isFiltered =
    Boolean(search) ||
    status !== "ALL" ||
    categoryId !== "ALL" ||
    departmentId !== "ALL" ||
    priority !== "ALL";

  return (
    <div>
      <PageHeader title="Reports" description="Every report routed through the system." />

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex h-10 w-64 items-center gap-2 rounded-lg border border-console-border/80 bg-surface px-3 shadow-xs transition-colors focus-within:border-brand/70">
          <Search className="size-4 text-ink-muted" />
          <input
            type="search"
            placeholder={t("Search title, code…")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted/70 focus:outline-none"
          />
        </label>

        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-44 rounded-lg border-console-border/80">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {STATUS_FILTERS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {t(opt.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Staff are scoped to a single department, so its handful of categories
            isn't worth a filter — admins, who see every department, keep it. */}
        {isAdmin && (
          <Select value={categoryId} onValueChange={setCategoryId}>
            <SelectTrigger className="w-44 rounded-lg border-console-border/80">
              <SelectValue placeholder={t("Category")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("All categories")}</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {isAdmin && (
          <Select value={departmentId} onValueChange={setDepartmentId}>
            <SelectTrigger className="w-44 rounded-lg border-console-border/80">
              <SelectValue placeholder={t("Department")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t("All departments")}</SelectItem>
              {departments.map((d) => (
                <SelectItem key={d.id} value={String(d.id)}>
                  {t(d.name)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Select value={priority} onValueChange={setPriority}>
          <SelectTrigger className="w-44 rounded-lg border-console-border/80">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PRIORITY_FILTERS.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {t(opt.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-xl border border-console-border/70 bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.02)] overflow-hidden">
        {isLoading ? (
          <div className="p-6 text-sm text-ink-muted">{t("Loading reports…")}</div>
        ) : error ? (
          <div className="p-6 text-sm text-destructive">{error}</div>
        ) : reports.length === 0 ? (
          <EmptyState title="No reports found" description="Try a different search or filter." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-right">{t("No.")}</TableHead>
                  <TableHead>{t("Code")}</TableHead>
                  <TableHead>{t("Title")}</TableHead>
                  <TableHead>{t("Category")}</TableHead>
                  <TableHead>{t("Review")}</TableHead>
                  {isAdmin && <TableHead>{t("Department")}</TableHead>}
                  <TableHead>{t("Priority")}</TableHead>
                  <TableHead>{t("Status")}</TableHead>
                  <TableHead>{t("Submitted")}</TableHead>
                  <TableHead className="text-right">{t("Actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {reports.map((report, i) => (
                  <TableRow key={report.id}>
                    <TableCell className="text-right font-mono text-xs text-ink-muted">
                      {page * pageSize + i + 1}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-ink-muted">{report.reportCode}</TableCell>
                    <TableCell className="font-medium text-ink tracking-tight">{report.title}</TableCell>
                    <TableCell className="text-xs text-ink-muted">{report.categoryName}</TableCell>
                    <TableCell>
                      <ReviewTypeBadge report={report} />
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-xs text-ink-muted">
                        {report.departmentName ? t(report.departmentName) : "—"}
                      </TableCell>
                    )}
                    <TableCell>
                      <PriorityBadge priority={report.priority} />
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={report.status} />
                    </TableCell>
                    <TableCell className="text-xs text-ink-muted tabular-nums">{formatDate(report.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs rounded-lg active:scale-95 transition-all" asChild>
                        <Link to={`${basePath}/${report.id}`}>{t("View")}</Link>
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            <div className="flex items-center justify-between border-t border-console-border/70 px-4 py-3 text-xs text-ink-muted tabular-nums">
              <span>
                {isFiltered
                  ? t("{count} found for this search", { count: totalElements })
                  : t("{count} {noun} for now", { count: totalElements, noun: t("reports") })}
              </span>
              {totalElements > 10 && (
                <div className="flex gap-2">
                  <Button size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                    {t("Previous")}
                  </Button>
                  <Button
                    size="sm"
                    disabled={page + 1 >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t("Next")}
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
