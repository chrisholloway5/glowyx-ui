import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "avatar-initials",
  title: "Avatar Initials",
  description: "The initials of a name in any script, for an avatar without a picture.",
  exports: ["initialsOf"],
} as const satisfies Item;
