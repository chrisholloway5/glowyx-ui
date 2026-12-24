import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "use-frame",
  title: "useFrame",
  description:
    "Calls a function once a frame, with the seconds since the last one, while an effect runs.",
} as const satisfies Item;
