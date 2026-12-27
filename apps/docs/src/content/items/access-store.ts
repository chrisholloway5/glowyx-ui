import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "access-store",
  title: "Access Store",
  description: "Keeps the answers of Access Gate, each asked once, and makes one of several.",
  exports: ["AccessAnswer", "AccessCheck"],
} as const satisfies Item;
