import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "cohort-chart-math",
  title: "Cohort Chart Math",
  description:
    "The shares, the weighted average and the curves of cohorts, for a chart or on a server.",
  exports: ["CohortCurve", "CohortRow", "CohortSeriesOptions", "cohortSeries"],
} as const satisfies Item;
