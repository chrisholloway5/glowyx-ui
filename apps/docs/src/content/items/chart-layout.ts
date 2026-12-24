import type { LibItem } from "../item.ts";

export default {
  id: "chart-layout",
  title: "Chart Layout",
  kind: "lib",
  description: "Places dots, labels and hexagons so that they don't cover each other.",
} as const satisfies LibItem;
