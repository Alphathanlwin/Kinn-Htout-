import { useCallback, useEffect, useRef, useState } from "react";
import { adminDashboardApi } from "../api/adminDashboardApi";
import { computeDashboardAnalytics } from "../lib/dashboardAnalytics";
import { generateAdminRecommendations } from "../lib/dssRules";

let adminDashboardCache = null;
const REFRESH_MS = 60_000;

/** Fetch a complete snapshot; an unavailable source must not look like an empty queue. */
export function useAdminDashboard() {
  const [snapshot, setSnapshot] = useState(() => adminDashboardCache);
  const [isLoading, setIsLoading] = useState(() => !adminDashboardCache);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [reviewed, setReviewed] = useState({});
  const fetching = useRef(false);

  const fetchAll = useCallback(async () => {
    if (fetching.current) return;
    fetching.current = true;
    setIsRefreshing(true);
    try {
      const [summary, categoryVolume, departmentPerformance, reports] = await Promise.all([
        adminDashboardApi.getSummary(),
        adminDashboardApi.getCategoryVolume(),
        adminDashboardApi.getDepartmentPerformance(),
        adminDashboardApi.getAllReports(),
      ]);
      if (!summary || !Array.isArray(categoryVolume) || !Array.isArray(departmentPerformance)) {
        throw new Error("Dashboard data is incomplete. Refresh to retry.");
      }
      const analytics = computeDashboardAnalytics({ summary, categoryVolume, departmentStats: departmentPerformance, reports });
      const recommendations = generateAdminRecommendations({ summary, departmentStats: departmentPerformance, reports, analytics });
      const next = { summary, categoryVolume, departmentPerformance, reports, analytics, recommendations, refreshedAt: new Date().toISOString() };
      adminDashboardCache = next;
      setSnapshot(next);
      setError(null);
    } catch (err) {
      setError(err?.response?.data?.message ?? err.message ?? "Unable to refresh decision support.");
    } finally {
      fetching.current = false;
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
    const refreshVisible = () => { if (document.visibilityState === "visible") fetchAll(); };
    const timer = window.setInterval(refreshVisible, REFRESH_MS);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [fetchAll]);

  // Review is not resolution: the recommendation remains visible until its cause is fixed.
  const dismissRecommendation = useCallback((id) => {
    const rec = snapshot?.recommendations.find((item) => item.id === id);
    if (rec) setReviewed((prev) => ({ ...prev, [id]: JSON.stringify([rec.reason, rec.evidence, rec.owner]) }));
  }, [snapshot]);
  const recommendations = (snapshot?.recommendations ?? []).map((rec) => ({
    ...rec,
    acknowledged: reviewed[rec.id] === JSON.stringify([rec.reason, rec.evidence, rec.owner]),
  }));

  return {
    summary: snapshot?.summary ?? null,
    categoryVolume: snapshot?.categoryVolume ?? [],
    departmentPerformance: snapshot?.departmentPerformance ?? [],
    reports: snapshot?.reports ?? [],
    analytics: snapshot?.analytics ?? null,
    recommendations,
    rawRecommendations: recommendations,
    dismissRecommendation,
    refreshedAt: snapshot?.refreshedAt,
    isLoading, isRefreshing, error,
    refresh: fetchAll,
  };
}
