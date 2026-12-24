import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-format-locale",
  title: "useFormatLocale",
  description:
    "The locale numbers are written in: the caller's, or the visitor's own once the page has hydrated.",
} as const satisfies Item;
