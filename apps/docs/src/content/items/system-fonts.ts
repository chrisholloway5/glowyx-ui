import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "system-fonts",
  title: "System Fonts",
  description:
    "Thirteen font stacks from what devices already have, so nothing has to be downloaded.",
  exports: ["systemFontStack", "systemFonts", "SystemFont", "SystemFontName"],
} as const satisfies Item;
