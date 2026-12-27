import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "link-preview-address",
  title: "Link Preview Address",
  description: "Writes a web address in the few letters that people read, with its real site.",
  exports: ["shortAddress"],
} as const satisfies Item;
