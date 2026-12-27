import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "emoji-en",
  title: "Emoji Names",
  description: "English names, other words and groups of all emoji, loaded only when needed.",
  size: {
    limit: 34_000,
    why: "It is a list of all 1,900 emoji with their names. Only a panel of emoji loads it, and only when it opens: 28 KB as most servers send it, with Brotli.",
  },
} as const satisfies Item;
