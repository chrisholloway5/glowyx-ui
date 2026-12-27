import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "right-source",
  title: "Right Source",
  description:
    "Where a right comes from, and what each role has of each, for the pieces on rights.",
  exports: [
    "EffectiveRight",
    "effectiveRights",
    "RightSource",
    "RightState",
    "RightsGroup",
    "RightsItem",
    "RightsRole",
    "RightsValue",
  ],
} as const satisfies Item;
