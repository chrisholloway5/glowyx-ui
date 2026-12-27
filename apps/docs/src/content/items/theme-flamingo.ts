import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-flamingo",
  title: "Flamingo",
  description: "Hot pink, hard black and plenty of white: fashion, not sugar.",
  category: "themes",
  keywords: ["flamingo", "hot pink", "fashion", "magazine", "beauty", "square corners"],
} as const satisfies Item;
