import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "scroll-to",
  title: "scrollToElement",
  description: "Scrolls to an element, below sticky bars, and tells when it has arrived.",
  exports: ["scrollToElement", "ScrollToElementOptions"],
} as const satisfies Item;
