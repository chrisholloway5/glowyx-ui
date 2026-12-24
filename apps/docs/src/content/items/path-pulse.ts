import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "path-pulse",
  title: "Path Pulse",
  description: "Light that travels along drawn lines using transform alone.",
  exports: ["pathMask", "pulseAxis", "pulseCss"],
} as const satisfies Item;
