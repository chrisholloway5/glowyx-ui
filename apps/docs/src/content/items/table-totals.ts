import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "table-totals",
  title: "Table Totals",
  description: "Sums, averages and counts over rows, by group and across two directions.",
  exports: [
    "aggregates",
    "pivotRows",
    "AggregateName",
    "AggregateResult",
    "PivotCell",
    "PivotColumn",
    "PivotField",
    "PivotHeading",
    "PivotKey",
    "PivotOptions",
    "PivotResult",
    "PivotRow",
    "PivotValue",
  ],
} as const satisfies Item;
