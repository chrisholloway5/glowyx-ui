import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "media-recording",
  title: "Media Recording",
  description: "Records a stream of sound or picture, with pauses, a longest time and its end.",
} as const satisfies Item;
