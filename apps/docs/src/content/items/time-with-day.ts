import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "time-with-day",
  title: "Time with Day",
  description: "A time of day, with its day where the hour alone could be another day's.",
} as const satisfies Item;
