import { useCallback, useEffect, useState } from "react";
import { useDebounce } from "@/hooks/useDebounce";
import { consoleReportsApi } from "../api/consoleReportsApi";

const PAGE_SIZE = 10;
/** How often the list silently re-fetches so newly approved reports appear without a manual reload. */
const AUTO_REFRESH_MS = 30_000;

/**
 * Owns the console Reports list's filters, pagination, and the fetched rows.
 *
 * @param {{status?: string}} [initialFilters]
 *   Pre-applies a filter on first load — e.g. a dashboard KPI card linking
 *   straight to "its" slice of the reports list (`?status=RESOLVED`).
 */
let metadataCache = {
  categories: null,
  departments: null,
};

export function useConsoleReportsList(initialFilters = {}) {
  const [reports, setReports] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [page, setPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState(initialFilters.status ?? "ALL");
  const [categoryId, setCategoryId] = useState("ALL");
  const [departmentId, setDepartmentId] = useState(initialFilters.departmentId ?? "ALL");
  const [priority, setPriority] = useState("ALL");
  const debouncedSearch = useDebounce(search, 300);

  const [categories, setCategories] = useState(() => metadataCache.categories ?? []);
  const [departments, setDepartments] = useState(() => metadataCache.departments ?? []);

  useEffect(() => {
    if (!metadataCache.categories) {
      consoleReportsApi.listCategories()
        .then((cats) => {
          metadataCache.categories = cats;
          setCategories(cats);
        })
        .catch(() => setCategories([]));
    }
    if (!metadataCache.departments) {
      consoleReportsApi.listDepartments()
        .then((depts) => {
          metadataCache.departments = depts;
          setDepartments(depts);
        })
        .catch(() => setDepartments([]));
    }
  }, []);

  useEffect(() => {
    setPage(0);
  }, [debouncedSearch, status, categoryId, departmentId, priority]);

  const fetchReports = useCallback(async ({ silent = false } = {}) => {
    // A background refresh must not flash the skeleton or wipe the table.
    if (!silent) setIsLoading(true);
    if (!silent) setError(null);
    try {
      const data = await consoleReportsApi.list({
        search: debouncedSearch || undefined,
        status: status === "ALL" ? undefined : status,
        categoryId: categoryId === "ALL" ? undefined : categoryId,
        departmentId: departmentId === "ALL" ? undefined : departmentId,
        priority: priority === "ALL" ? undefined : priority,
        page,
        size: PAGE_SIZE,
      });
      // api-standards.md: list endpoints return either a bare array or the paged envelope.
      if (Array.isArray(data)) {
        setReports(data);
        setTotalElements(data.length);
        setTotalPages(1);
      } else {
        setReports(data.content ?? []);
        setTotalElements(data.totalElements ?? 0);
        setTotalPages(data.totalPages ?? 1);
      }
    } catch (err) {
      // On a background refresh, keep the rows already on screen rather than
      // replacing the table with an error over a transient blip.
      if (!silent) setError(err?.response?.data?.message ?? "Failed to load reports");
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [debouncedSearch, status, categoryId, departmentId, priority, page]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Poll while the tab is visible so reports approved elsewhere (or freshly
  // filed) surface on their own; also refetch the moment the tab regains focus.
  useEffect(() => {
    const refreshIfVisible = () => {
      if (document.visibilityState === "visible") fetchReports({ silent: true });
    };
    const intervalId = setInterval(refreshIfVisible, AUTO_REFRESH_MS);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [fetchReports]);

  return {
    reports,
    totalElements,
    totalPages,
    page,
    setPage,
    pageSize: PAGE_SIZE,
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
  };
}
