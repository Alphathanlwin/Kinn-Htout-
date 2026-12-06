import { describe, it, expect } from "vitest";
import { categoryDivIcon, getPinAlertFlags } from "./leafletIcons";

describe("getPinAlertFlags", () => {
  it("enables urgent and breached flags for active reports", () => {
    expect(getPinAlertFlags({ status: "ASSIGNED", priority: "URGENT" })).toEqual({
      isBreached: false,
      isUrgent: true,
    });
    expect(getPinAlertFlags({ status: "IN_PROGRESS", priority: "HIGH", isSlaBreached: true })).toEqual({
      isBreached: true,
      isUrgent: false,
    });
  });

  it("disables urgent and breached animations for CLOSED, RESOLVED, and REJECTED reports", () => {
    for (const status of ["CLOSED", "RESOLVED", "REJECTED"]) {
      const flags = getPinAlertFlags({
        status,
        priority: "URGENT",
        priorityScore: 95,
        isSlaBreached: true,
        slaStatus: "BREACHED",
      });
      expect(flags).toEqual({ isBreached: false, isUrgent: false });

      const icon = categoryDivIcon("#ef4444", { name: "Roads" }, flags);
      expect(icon.options.className).toBe("");
      expect(icon.options.html).not.toContain("urgent-sonar-wave");
      expect(icon.options.html).not.toContain("urgent-center-glow");
    }
  });
});
