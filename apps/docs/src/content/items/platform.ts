import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "platform",
  title: "Platform",
  description: "Tells which system a browser's user agent names, on a server too.",
  exports: ["platformOf", "Platform"],
} as const satisfies Item;
