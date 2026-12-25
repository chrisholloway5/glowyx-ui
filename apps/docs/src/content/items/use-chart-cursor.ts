import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-chart-cursor",
  title: "useChartCursor",
  description: "One tab stop that walks a chart's points, shared by pointer, finger and keyboard.",
  size: {
    limit: 2_900,
    why: "Every chart takes its cursor from it: mouse, finger, keys, a screen reader, a pinned tooltip and a group, and all of them keep their place while rows come and go.",
  },
} as const satisfies Item;
