import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "radial-bar-rings",
  title: "Radial Bar Rings",
  description: "Which rings a radial bar chart has, how long they are, and where names fit.",
} as const satisfies Item;
