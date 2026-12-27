import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "message-form-mail",
  title: "Message Form Mail",
  description: "Writes what was typed into a form into the address of a prepared email.",
} as const satisfies Item;
