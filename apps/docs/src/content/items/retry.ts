import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "retry",
  title: "Retry",
  description: "Tries something again after growing pauses, and stops when it is told to.",
  exports: ["retry", "backoffDelay", "wait", "RetryOptions"],
} as const satisfies Item;
