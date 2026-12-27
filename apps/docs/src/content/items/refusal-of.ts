import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "refusal-of",
  title: "Refusal Of",
  description:
    "Makes an error of an answer that refuses, with the words that are meant for people.",
} as const satisfies Item;
