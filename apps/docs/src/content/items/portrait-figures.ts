import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "portrait-figures",
  title: "Portrait Figures",
  description: "The twelve people that Sample Portraits draws.",
  size: {
    limit: 6000,
    why: "It is twelve drawn people. A server draws them, so a page only carries them when a client component does.",
  },
} as const satisfies Item;
