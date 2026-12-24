import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "hold-hidden-inputs",
  title: "Hold hidden inputs",
  description:
    "Keeps a control's hidden input inside the part around it, so it scrolls with the rest.",
} as const satisfies Item;
