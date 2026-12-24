import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "toast-store",
  title: "Toast Store",
  description: "The queue of toasts that toast() fills and the Toaster shows.",
} as const satisfies Item;
