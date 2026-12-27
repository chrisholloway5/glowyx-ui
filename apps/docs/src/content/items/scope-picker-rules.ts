import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "scope-picker-rules",
  title: "Scope Picker Rules",
  description: "Whether a unit is in a scope of Scope Picker, for the page and the server.",
  exports: ["inScope", "Scope", "ScopeEntry", "tidyScope"],
} as const satisfies Item;
