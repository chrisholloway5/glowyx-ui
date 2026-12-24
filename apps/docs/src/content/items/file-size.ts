import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "file-size",
  title: "File Size",
  description: "Writes a number of bytes the way people read it: 248 kB, 1.2 MB.",
  exports: ["formatBytes", "FormatBytesOptions"],
} as const satisfies Item;
