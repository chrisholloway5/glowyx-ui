import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "download-file",
  title: "Download File",
  description: "Saves text, data or a picture as a file with the name you give it.",
  exports: ["downloadFile", "DownloadFileOptions"],
} as const satisfies Item;
