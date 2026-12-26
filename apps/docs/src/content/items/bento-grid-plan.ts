import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "bento-grid-plan",
  title: "Bento Grid Plan",
  description: "Works out where tiles of different sizes lie, and lets them grow over the holes.",
  exports: ["BentoPlan", "BentoSpan", "closePlan", "planTiles", "readPlan"],
} as const satisfies Item;
