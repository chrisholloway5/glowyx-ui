import type { Item } from "../item.ts";

export default {
  kind: "block",
  id: "features-split",
  category: "website-templates",
  family: "feature-basics",
  title: "Feature Beside a Picture",
  description: "One benefit told in full: the words and a checklist beside a large picture.",
  keywords: ["feature", "split", "image and text", "checklist", "benefit", "two columns"],
  makeItYours: [
    {
      text: "The words, the points and the picture stand in `features-split-data.tsx`. Tell one thing, and let the title be what somebody gets from it.",
    },
    {
      text: "A point begins in bold: those words have to do for people who read no further. Three or four are enough, and an empty list leaves them out.",
    },
    {
      text: "The `picture` is an `img` of 4:3 with its `width` and `height`, or any element. Give it an `alt` that says what the words don't, or an empty one if they say it all:",
      code: '<FeaturesSplit\n  side="start"\n  picture={<img src="/forms.png" alt="" width={1280} height={960} />}\n/>',
    },
    {
      text: "`side` changes the sides on a wide page and nowhere else. For several in a row take Features in Rows.",
    },
  ],
  accessibility:
    "A section named by its title. The words come before the picture in the page, whichever side it stands on, so a phone never shows a picture without having said what it is about. The points are a list whose check marks are hidden from screen readers. Beside words that are longer the picture stays in sight while they scroll by.",
} as const satisfies Item;
