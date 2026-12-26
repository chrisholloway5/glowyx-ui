import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "period-stepper-state",
  title: "Period Stepper State",
  description: "What a Period Stepper works out and tells its parts, and how it writes a period.",
  size: {
    limit: 2600,
    why: "Everything that the arrows and the calendar both need is here, so that a stepper without a calendar doesn't load one.",
  },
} as const satisfies Item;
