import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-conditions",
  title: "Date Conditions",
  description: "Tests a date against a filter such as before, between or in the last 7 days.",
  exports: [
    "DateFilterOperator",
    "DateFilterUnit",
    "DateFilterValue",
    "DateFilterContext",
    "DateFilterCell",
    "DateFilterMoments",
    "DateFilterSentences",
    "DescribeDateFilterOptions",
    "dateFilterDays",
    "isWholeDateFilter",
    "matchesDateFilter",
    "dateFilterRange",
    "describeDateFilter",
  ],
} as const satisfies Item;
