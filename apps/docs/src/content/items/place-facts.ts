import type { Item } from "../item.ts";

// Without `exports`: the templates take it from its own file, and it stays out of glowyx-ui.
export default {
  kind: "lib",
  id: "place-facts",
  title: "Place Facts",
  description:
    "One record for a place: address, phone, hours, way there; every page reads from it.",
} as const satisfies Item;
