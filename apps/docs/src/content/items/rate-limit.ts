import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "rate-limit",
  title: "Debounce and Throttle",
  description: "Calls a function less often: after a pause, or at most once in a while.",
  exports: ["debounce", "throttle", "RateLimited"],
} as const satisfies Item;
