import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "column-match",
  title: "Column Match",
  description:
    "Guesses which column of a pasted or uploaded table fills which field, and checks it.",
  size: {
    limit: 4900,
    why: "It reads dates, numbers and choices as people write them, says in words what is wrong, and works in slices. Only a page that imports tables loads it.",
  },
} as const satisfies Item;
