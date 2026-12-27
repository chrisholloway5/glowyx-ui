import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "recovery-phrase-field-words",
  title: "Recovery Phrase Words",
  description: "Reads the words of a pasted text and finds those to offer.",
} as const satisfies Item;
