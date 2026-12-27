import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "address-conditions",
  title: "Address Conditions",
  description: "Writes one filter as the text of a parameter in an address, and reads it back.",
} as const satisfies Item;
