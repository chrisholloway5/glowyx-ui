import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "email-field-suggest",
  title: "Email Field Suggest",
  description:
    "Cleans an e-mail address, and finds the provider that a mistyped one was meant for.",
  exports: ["suggestEmail"],
} as const satisfies Item;
