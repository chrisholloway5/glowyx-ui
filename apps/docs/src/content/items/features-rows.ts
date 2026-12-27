import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-rows",
  category: "website-templates",
  family: "feature-basics",
  title: "Features in Rows",
  description: "Three or four features in turn, picture and text changing sides from row to row.",
  keywords: ["features", "zigzag", "alternating", "product tour", "image and text", "steps"],
  makeItYours: [
    {
      text: "The rows stand in `features-rows-data.tsx`. A row's `picture` is any element: an `img` with its `width` and `height`, or a screen of your product. Cut it to 4:3, and leave out what isn't about the row's words.",
    },
    {
      text: "Without a `picture` a row is a statement over the whole width. One in the middle gives the eye a rest, and the pictures go on changing sides after it.",
    },
    {
      text: '`look="connected"` leads a line from row to row, for steps that follow each other.',
    },
    {
      text: "The grounds behind the pictures are the three lights of your theme, thinned: `grounds` in the section's file.",
    },
  ],
  accessibility:
    "Each row has a heading one level below the section's title. The words come before the picture in every row, and only the grid changes the sides, so the order for the eye, for the keyboard and for a screen reader is the same on a phone. The links say where they lead.",
} as const satisfies Item;
