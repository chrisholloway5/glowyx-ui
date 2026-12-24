import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "webvtt",
  title: "WebVTT",
  description: "Reads a WebVTT file into cues: captions, chapters or preview pictures.",
  exports: ["parseVtt", "thumbnailAt", "MediaCue", "MediaThumbnail"],
} as const satisfies Item;
