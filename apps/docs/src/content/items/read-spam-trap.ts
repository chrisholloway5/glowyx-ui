import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "read-spam-trap",
  title: "Read Spam Trap",
  description: "Judges on the server whether a form with a Spam Trap was sent by a person.",
  exports: ["readSpamTrap", "ReadSpamTrapOptions", "SpamVerdict"],
} as const satisfies Item;
