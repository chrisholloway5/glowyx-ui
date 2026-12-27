import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "chart-export-paint",
  title: "Chart Export Paint",
  description: "Writes the colours and the striped fills of a page as SVG.",
} as const satisfies Item;
