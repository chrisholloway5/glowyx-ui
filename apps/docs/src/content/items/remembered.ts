import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "remembered",
  title: "Remembered",
  description: "How useRemembered stores a value, and how a server or an inline script reads it.",
  exports: ["readRemembered", "rememberedScript", "RememberedKey", "RememberedRules"],
} as const satisfies Item;
