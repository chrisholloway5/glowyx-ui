import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "image-export",
  title: "Image Export",
  description: "Cuts, turns and shrinks a picture in the browser and gives back a file.",
  exports: [
    "exportImage",
    "loadBitmap",
    "adjustMatrix",
    "ImageExportError",
    "ColorMatrix",
    "ExportImageOptions",
    "ImageAdjustments",
  ],
  size: {
    limit: 2900,
    why: "Loading, turning, shrinking, colouring and writing are one job here, with a sentence for each way it can fail.",
  },
} as const satisfies Item;
