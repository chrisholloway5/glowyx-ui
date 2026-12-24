import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "run-status",
  title: "Run Status",
  description: "The states of an answer, a tool or a run, each with its icon and its word.",
  exports: [
    "isActive",
    "runStatusIconClasses",
    "runStatusIcons",
    "runStatusLabels",
    "toRunStatus",
    "ChatStatus",
    "RunStatus",
  ],
} as const satisfies Item;
