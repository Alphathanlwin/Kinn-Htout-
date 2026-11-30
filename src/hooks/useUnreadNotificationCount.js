import { useEffect, useState } from "react";
import { api } from "@/services/apiClient";
import { NOTIFICATIONS_READ_EVENT } from "@/lib/notificationEvents";

const POLL_INTERVAL_MS = 15000; // Refresh visible alerts promptly, without polling hidden tabs.

/** Powers the console notification bell's badge — GET /api/notifications/unread-count. */
export function useUnreadNotificationCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    function fetchCount() {
      api
        .get("/notifications/unread-count")
        .then(({ data }) => {
          if (!cancelled) setCount(data.count);
        })
        .catch(() => {
          // Silent — a stale/missing badge count isn't worth surfacing an error for.
        });
    }

    fetchCount();
    function refreshVisible() {
      if (document.visibilityState === "visible") fetchCount();
    }
    const interval = setInterval(refreshVisible, POLL_INTERVAL_MS);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);

    // A read action elsewhere (notifications page "Mark all read", tapping a
    // notification) — update now instead of waiting for the next poll.
    function onRead(event) {
      if (event.detail?.all && !cancelled) setCount(0);
      fetchCount();
    }
    window.addEventListener(NOTIFICATIONS_READ_EVENT, onRead);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener(NOTIFICATIONS_READ_EVENT, onRead);
    };
  }, []);

  return count;
}
