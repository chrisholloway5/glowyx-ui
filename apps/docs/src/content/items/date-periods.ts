import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "date-periods",
  title: "Date Periods",
  description:
    "Last 7 days, this quarter, the month before: periods as dates, worked out anywhere.",
  exports: [
    "DatePresetOption",
    "DatePeriodSettings",
    "ResolvePresetSettings",
    "PreviousPeriodSettings",
    "PeriodUnit",
    "PeriodValue",
    "PeriodDates",
    "PeriodComparison",
    "PeriodSelection",
    "ResolvedPeriod",
    "PeriodBucket",
    "dateRangePresets",
    "resolveDatePreset",
    "periodOf",
    "periodRange",
    "shiftPeriod",
    "previousPeriod",
    "resolvePeriod",
    "bucketsFor",
  ],
} as const satisfies Item;
