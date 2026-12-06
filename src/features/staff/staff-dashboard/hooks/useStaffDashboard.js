import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/app/providers/AuthProvider";
import { staffDashboardApi } from "../api/staffDashboardApi";
import { computeStaffDashboardAnalytics, generateStaffRecommendations } from "../lib/staffAnalytics";

// Never reuse another staff member's department snapshot after switching accounts.
const cache = new Map();
export function useStaffDashboard() {
  const { user } = useAuth();
  const userId = user?.id ?? user?.userId;
  const departmentId = user?.departmentId;
  const scope = `${userId}:${departmentId}`;
  const currentScope = useRef(scope);
  currentScope.current = scope;
  const fetching = useRef(new Set());
  const [snapshot, setSnapshot] = useState(() => cache.get(scope) ?? null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [reviewed, setReviewed] = useState({});

  const fetchData = useCallback(async () => {
    if (userId == null || departmentId == null) {
      setError("Your staff account needs an assigned department before loading decision support.");
      return;
    }
    if (fetching.current.has(scope)) return;
    fetching.current.add(scope);
    setIsRefreshing(true);
    try {
      const [summary, reports, performances] = await Promise.all([
        staffDashboardApi.getSummary(), staffDashboardApi.getAllReports(), staffDashboardApi.getDepartmentPerformance(),
      ]);
      if (!summary || !Array.isArray(performances)) throw new Error("Department dashboard data is incomplete.");
      if (reports.some((r) => String(r.departmentId) !== String(departmentId))
          || (summary.recentReports || []).some((r) => String(r.departmentId) !== String(departmentId))) {
        throw new Error("Report scope does not match your department. Refresh to retry.");
      }
      const next = { scope, summary, reports, performance: performances.find((d) => String(d.departmentId) === String(departmentId)) ?? null, refreshedAt: new Date().toISOString() };
      cache.set(scope, next);
      if (currentScope.current === scope) { setSnapshot(next); setError(null); }
    } catch (err) {
      if (currentScope.current === scope) setError(err?.response?.data?.message ?? err.message ?? "Unable to load department decision support.");
    } finally {
      fetching.current.delete(scope);
      if (currentScope.current === scope) setIsRefreshing(false);
    }
  }, [scope, userId, departmentId]);

  useEffect(() => {
    setSnapshot(cache.get(scope) ?? null);
    setReviewed({});
    setError(null);
    fetchData();
    const refreshVisible = () => { if (document.visibilityState === "visible") fetchData(); };
    const timer = window.setInterval(refreshVisible, 60_000);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => { window.clearInterval(timer); window.removeEventListener("focus", refreshVisible); document.removeEventListener("visibilitychange", refreshVisible); };
  }, [scope, fetchData]);

  const visible = snapshot?.scope === scope ? snapshot : null;
  const analytics = useMemo(() => computeStaffDashboardAnalytics({ summary: visible?.summary, reports: visible?.reports ?? [], performance: visible?.performance }), [visible]);
  const rawRecommendations = useMemo(() => generateStaffRecommendations(visible?.reports ?? [], analytics, userId), [visible, analytics, userId]);
  const dismissRecommendation = useCallback((id) => {
    const rec = rawRecommendations.find((r) => r.id === id);
    if (rec) setReviewed((prev) => ({ ...prev, [id]: JSON.stringify([rec.reason, rec.evidence, rec.owner]) }));
  }, [rawRecommendations]);
  const recommendations = rawRecommendations.map((r) => ({ ...r, acknowledged: reviewed[r.id] === JSON.stringify([r.reason, r.evidence, r.owner]) }));

  return { summary: visible?.summary ?? null, reports: visible?.reports ?? [], analytics, recommendations, dismissRecommendation, refreshedAt: visible?.refreshedAt, isLoading: !visible && !error, isRefreshing, error, refetch: fetchData };
}
