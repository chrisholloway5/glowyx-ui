import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "avatar-group-layout",
  title: "Avatar Group Layout",
  description:
    "Whom an Avatar Group shows, how its avatars are cut out, and what its number knows.",
} as const satisfies Item;
