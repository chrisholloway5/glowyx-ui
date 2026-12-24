import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "spring",
  title: "Spring",
  description: "Steps a spring the same way at every frame rate.",
} as const satisfies Item;
