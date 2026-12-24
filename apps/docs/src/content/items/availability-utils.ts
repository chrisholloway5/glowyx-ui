import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "availability-utils",
  title: "Availability Utils",
  description:
    "Weekly hours as data: is it open at a moment, which times are free, which suit most.",
  exports: [
    "HoursSpan",
    "HoursOverride",
    "WeeklyHours",
    "OpeningStateOptions",
    "OpeningState",
    "AvailabilityRange",
    "AvailableSpansOptions",
    "AvailableSpan",
    "EqualDays",
    "AvailabilityResponse",
    "CommonTime",
    "openingState",
    "availableSpans",
    "groupEqualDays",
    "commonTimes",
  ],
} as const satisfies Item;
