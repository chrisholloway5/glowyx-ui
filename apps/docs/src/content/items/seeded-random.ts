import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "seeded-random",
  title: "Seeded Random",
  description: "Random-looking numbers that are the same on the server and in the browser.",
} as const satisfies Item;
