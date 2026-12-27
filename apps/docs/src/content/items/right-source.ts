import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "right-source",
  title: "Right Source",
  description:
    "Where a right comes from, and what each role has of each, for the pieces on rights.",
  exports: [
    "EffectiveRight",
    "effective",
    "Right",
    "RightSource",
    "RightState",
    "RightsGroup",
    "RightsRole",
    "RightsValue",
  ],
} as const satisfies Item;
