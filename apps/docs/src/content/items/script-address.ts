import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "script-address",
  title: "Script Address",
  description: "Keeps an address that runs a script out of a link, which React 18 lets through.",
} as const satisfies Item;
