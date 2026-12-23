import type { ComponentType } from "react";
import { AnalyticsDashboard } from "./analytics-dashboard/analytics-dashboard";

/** The block of each block page, by slug. */
export const blocks: Record<string, ComponentType> = {
  "analytics-dashboard": AnalyticsDashboard,
};
