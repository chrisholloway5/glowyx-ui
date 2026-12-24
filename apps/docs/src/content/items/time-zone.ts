import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "time-zone",
  title: "Time Zone",
  description:
    "Turns a wall-clock time in a zone into a moment and back, right on days clocks change.",
  exports: [
    "TimeZoneId",
    "InstantLike",
    "ToInstantOptions",
    "ClockChange",
    "epochOf",
    "toInstant",
    "toWallTime",
    "timeZoneOffset",
    "timeZoneLabel",
    "localTimeZone",
    "timeZones",
    "isSameTimeZone",
    "dayBounds",
    "nextClockChange",
  ],
} as const satisfies Item;
