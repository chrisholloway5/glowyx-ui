import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-render",
  title: "useRender",
  description:
    "Base UI's useRender, which draws a link whose address runs a script without that address.",
} as const satisfies Item;
