import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "tone-file",
  title: "Tone File",
  description: "Makes a short tone as the address of a sound, so that no file has to be loaded.",
} as const satisfies Item;
