import analyticsDashboard from "./items/analytics-dashboard.ts";
import type { BlockDoc } from "./types.ts";

/** Every block, in the order the sidebar lists them. */
export const blockDocs: BlockDoc[] = [
  {
    ...analyticsDashboard,
    slug: "analytics-dashboard",
    category: "charts",
    registryName: "analytics-dashboard",
    files: ["analytics-dashboard.tsx", "analytics-dashboard-data.ts"],
    usage: `import { AnalyticsDashboard } from "@/components/analytics-dashboard/analytics-dashboard";

export default function Page() {
  return (
    <main>
      <AnalyticsDashboard />
    </main>
  );
}`,
  },
];
