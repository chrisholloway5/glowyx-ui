import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "trace-tree",
  title: "Trace Tree",
  description: "Turns the loose steps of a run into a tree with own times and the longest path.",
  exports: [
    "buildTrace",
    "TraceFlag",
    "TraceGap",
    "TraceNode",
    "TraceOptions",
    "TraceSpan",
    "TraceTree",
  ],
} as const satisfies Item;
