import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "media-captions",
  title: "Media Captions",
  description: "Says which captions of a player are on, how they look and who draws them.",
} as const satisfies Item;
