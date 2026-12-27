import type { Item } from "../item.ts";

// Without `exports`: the sums of Journey Card, whose props say the same in words.
export default {
  kind: "lib",
  id: "journey-times",
  title: "Journey Times",
  description: "Works out how long a journey takes and how much time there is for each change.",
} as const satisfies Item;
