// Written by `npm run sync` from the pieces' own files. Don't edit it.

import type { ComponentType } from "react";

/** The component of each block. */
export const blocks = {
  "analytics-dashboard": () =>
    import("../blocks/analytics-dashboard/analytics-dashboard.tsx").then((file) => ({
      default: file.AnalyticsDashboard,
    })),
} as const satisfies Readonly<Record<string, () => Promise<{ default: ComponentType }>>>;
