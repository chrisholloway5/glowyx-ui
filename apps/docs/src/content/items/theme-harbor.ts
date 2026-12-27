import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "theme-harbor",
  title: "Harbour",
  description: "Navy by day, sailcloth on navy by night.",
  category: "themes",
  keywords: ["harbour", "harbor", "navy", "maritime", "sailing", "clubs", "schools"],
} as const satisfies Item;
