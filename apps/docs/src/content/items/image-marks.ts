import type { Item } from "../item.ts";

export default {
  kind: "lib",
  id: "image-marks",
  title: "Image Marks",
  description: "Draws stored arrows, boxes, text and black bars over a picture or into its pixels.",
  exports: ["ImageMarks", "markColors", "paintMarks", "ImageMark", "ImageMarksProps"],
  size: {
    limit: 3500,
    why: "Six kinds of marks, words that wrap without a font to measure them, and the two ways to draw them belong together, or the file would differ from the screen.",
  },
} as const satisfies Item;
