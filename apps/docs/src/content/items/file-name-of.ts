import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "file-name-of",
  title: "File Name Of",
  description: "Reads the name of a file from an answer's Content-Disposition.",
  exports: ["fileNameOf"],
} as const satisfies Item;
