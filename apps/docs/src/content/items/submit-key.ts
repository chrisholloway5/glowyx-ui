import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "submit-key",
  title: "Submit Key",
  description: "Tells an Enter that sends from one that confirms a word or makes a new line.",
  exports: ["isSubmitKey", "SubmitOn"],
} as const satisfies Item;
